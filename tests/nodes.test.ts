import { describe, expect, it } from 'vitest';
import {
  applyAction,
  choices,
  eventChoiceBlocked,
  eventChoices,
  loadSave,
  mustYield,
  newRun,
  pickable,
  serializeSave,
} from '../src/core';
import type { ItemRef, OwnedUnit, PlayerAction, RunState } from '../src/core';
import { arrangeBoard, botStep } from '../src/tools/bot';
import { useGame } from '../src/ui/store';
import { ctx } from './helpers';

/** Every kind of place can be walked into, played and left: nothing gets stuck. */

const ok = (s: RunState, a: PlayerAction): RunState => {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
};
const unit = (uid: number, def: string, slot: OwnedUnit['slot'], items: string[] = []): OwnedUnit => ({
  uid,
  def,
  items,
  bonus: {},
  slot,
});
const bench = (index: number) => ({ kind: 'bench' as const, index });

describe('a fight with nobody to field', () => {
  /** The first fight with the whole purse rerolled away. */
  const broke = (): RunState => ({ ...newRun(ctx, 3), gold: 0, units: [] });

  it('can be given up as a loss, and the run goes on', () => {
    const s = broke();
    expect(mustYield(s)).toBe(true);
    const after = ok(s, { type: 'startBattle' });
    expect(after.phase.kind).toBe('map');
    expect(after.health).toBeLessThan(s.health);
    expect(after.gold).toBe(ctx.config.economy.recruit.lossGold);
    expect(after.stats.battlesLost).toBe(1);
  });

  it('cannot be given up while a recruit is in reach, or a unit waits on the bench', () => {
    const rich = { ...broke(), gold: 10 };
    expect(applyAction(ctx, rich, { type: 'startBattle' }).ok).toBe(false);
    const held = { ...broke(), units: [unit(1, 'squire', bench(0))] };
    expect(applyAction(ctx, held, { type: 'startBattle' }).ok).toBe(false);
  });
});

describe('event choices', () => {
  const at = (event: string, over: Partial<RunState>): RunState => {
    const s = newRun(ctx, 7);
    const node = Object.values(s.map.nodes).find((n) => n.type === 'event')!;
    return { ...s, ...over, phase: { kind: 'event', node: node.id, event, chosen: null } };
  };

  it('never gamble away the last of your health', () => {
    const vial = (health: number) => {
      const s = at('alchemist', { health });
      if (s.phase.kind !== 'event') throw new Error('no event');
      return eventChoiceBlocked(ctx, s, eventChoices(ctx, s, s.phase)[0]!);
    };
    expect(vial(10)).toBe('That would cost the last of your health');
    expect(vial(11)).toBeNull();
  });

  it("bar the forge's card once its item is gone", () => {
    const item = ctx.content.db.recipes[0]!;
    const s0 = at('old_forge', { inventory: [item.inputs[0]!] });
    if (s0.phase.kind !== 'event') throw new Error('no event');
    const finish = { from: item.inputs[0]!, into: item.output };
    const s: RunState = { ...s0, phase: { ...s0.phase, rolled: { kind: 'forge', finish, melt: null } } };
    if (s.phase.kind !== 'event') throw new Error('no event');
    const card = eventChoices(ctx, s, s.phase)[0]!;
    expect(eventChoiceBlocked(ctx, s, card)).toBeNull();
    expect(eventChoiceBlocked(ctx, { ...s, inventory: [] }, card)).toBe('You no longer have that item');
  });
});

describe('an evolution choice', () => {
  it('never jams on a copy left with no room', () => {
    // A quest evolves one of three squires: the third, waiting for the merge, has nowhere to go.
    const full = Array.from({ length: ctx.config.run.benchSize }, (_, i) =>
      unit(i + 1, i < 2 ? 'squire' : `t_${i}`, bench(i)),
    );
    const s0 = newRun(ctx, 3);
    const s: RunState = {
      ...s0,
      units: [...full, unit(99, 'squire', bench(-1), [ctx.content.db.recipes[0]!.inputs[0]!])],
      evolution: { from: 'squire', uids: [1], options: [ctx.content.db.units.squire!.evolvesInto[0]!] },
    };
    const after = ok(s, { type: 'chooseEvolution', index: 0 });
    expect(after.evolution).toBeNull();
    expect(after.units.some((u) => u.uid === 99)).toBe(false);
    expect(after.gold).toBeGreaterThan(s.gold);
    expect(after.inventory).toHaveLength(s.inventory.length + 1);
  });
});

describe('a practice excursion', () => {
  it('goes back to the testing area once you turn back from the site', () => {
    const s0 = newRun(ctx, 5);
    const from = s0.path[s0.path.length - 1]!;
    const gate = Object.keys(s0.map.sites ?? {})[0]!;
    const run: RunState = {
      ...s0,
      phase: { kind: 'map' },
      site: { gate, from, path: [], scouts: 0 },
      takenGates: [gate],
    };
    useGame.getState().startPractice(run, gate);
    useGame.getState().dispatch({ type: 'leaveSite' });
    expect(useGame.getState().run).toBeNull();
    expect(useGame.getState().overlay).toBe('testing');
  });
});

describe('random walks', () => {
  /** A small seeded stream of 0 to 1, apart from the run's own. */
  const dice = (seed: number) => {
    let x = seed * 7919 + 1;
    return (): number => {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      return ((x >>> 8) & 0xffff) / 65536;
    };
  };

  /** The moves worth trying in this state; the bot plays what is not listed. */
  function moves(s: RunState, rnd: () => number): PlayerAction[] {
    const ph = s.phase;
    if (s.evolution) return s.evolution.options.map((_, index) => ({ type: 'chooseEvolution', index }));
    switch (ph.kind) {
      case 'map':
        return [
          ...choices(s).map((node): PlayerAction => ({ type: 'chooseNode', node })),
          ...(s.site ? [{ type: 'scoutSite' } as const, { type: 'leaveSite' } as const] : []),
        ];
      case 'prepare':
        return [
          { type: 'travelerChoose', hire: rnd() < 0.5 },
          ...[0, 1, 2].map((index): PlayerAction => ({ type: 'recruitBuy', index })),
          { type: 'startBattle' },
          { type: 'recruitReroll' },
        ];
      case 'pit':
        return [{ type: 'pitMode', mode: 'join' }, { type: 'pitMode', mode: 'wager' }, { type: 'leaveNode' }];
      case 'event':
        return [
          { type: 'leaveNode' },
          ...(ph.chosen === null ? eventChoices(ctx, s, ph) : []).map((c, index): PlayerAction => {
            const uids = c.pick
              ? pickable(ctx, s, c)
                  .slice(0, c.count ?? 1)
                  .map((u) => u.uid)
              : [];
            return { type: 'eventChoose', index, ...(uids.length ? { uids } : {}) };
          }),
        ];
      case 'rest':
        return [
          { type: 'restChoose', choice: 'heal' },
          { type: 'restChoose', choice: 'boost' },
        ];
      case 'inn':
        return [
          { type: 'leaveNode' },
          { type: 'innEat', meals: 1 },
          { type: 'innSlot' },
          ...ph.offers.map((_, index): PlayerAction => ({ type: 'innBuy', index })),
        ];
      case 'smithy': {
        const refs: ItemRef[] = [
          ...s.inventory.map((_, index) => ({ kind: 'bench' as const, index })),
          ...s.units.flatMap((u) =>
            u.items.map((_, index) => ({ kind: 'unit' as const, uid: u.uid, index })),
          ),
        ];
        return [
          { type: 'leaveNode' },
          ...ph.offers.map((_, index): PlayerAction => ({ type: 'smithyBuy', index })),
          ...refs.map((item): PlayerAction => ({ type: 'smithyReforge', item })),
          ...refs.map((item): PlayerAction => ({ type: 'smithySplit', item })),
        ];
      }
      case 'spoils':
        return ph.items.map((_, index): PlayerAction => ({ type: 'pickItem', index }));
      case 'treasure':
        return [
          { type: 'takeTreasureGold' },
          { type: 'leaveNode' },
          ...ph.items.map((_, index): PlayerAction => ({ type: 'pickItem', index })),
        ];
      case 'siegePrize':
        return ph.cards.map((_, index): PlayerAction => ({ type: 'siegePrize', index }));
      default:
        return [];
    }
  }

  it('reach the end of the run, and every state on the way saves and loads', () => {
    const met = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const rnd = dice(seed);
      let s = newRun(ctx, seed);
      let steps = 0;
      for (; s.phase.kind !== 'ended' && steps < 1500; steps++) {
        // Kept alive through most of the run, so it reaches the far places too.
        if (steps < 500 && s.health < 40) s = { ...s, health: 100 };
        const ph = s.phase;
        if ('node' in ph) met.add(s.map.nodes[ph.node]!.type);
        if (s.site) met.add('excursion');
        if (ph.kind === 'prepare' && rnd() < 0.4) s = arrangeBoard(ctx, s);
        const ranked = moves(s, rnd)
          .map((a) => ({
            a,
            // Mostly down a risky branch where there is one, as a hoard waits at the end of few roads.
            at:
              a.type === 'chooseNode' && s.map.nodes[a.node]?.branch?.flavour === 'risky'
                ? rnd() - 0.7
                : rnd(),
          }))
          .sort((a, b) => a.at - b.at);
        // The first move that works; the rest are not run, as some are slow (a wager's trial fights).
        let next: RunState | null = null;
        for (const { a } of ranked) {
          const r = applyAction(ctx, s, a);
          if (!r.ok) continue;
          next = r.state;
          break;
        }
        s = next ?? botStep(ctx, s, { picks: [] });
        const back = loadSave(ctx, serializeSave(s, 1));
        if (!back.ok) throw new Error(`seed ${seed}, ${ph.kind}: ${back.reason}`);
      }
      expect(s.phase.kind, `seed ${seed} after ${steps} steps`).toBe('ended');
    }
    const kinds = ['battle', 'elite', 'boss', 'inn', 'siege', 'bounty', 'encounter', 'pit', 'treasure'];
    kinds.push('smithy', 'hoard', 'excursion', 'detour', 'event', 'minigame', 'prisoner', 'quest', 'rest');
    expect(kinds.filter((k) => !met.has(k))).toEqual([]);
  }, 60_000);
});
