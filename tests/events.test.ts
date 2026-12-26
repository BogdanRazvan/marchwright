import { describe, expect, it } from 'vitest';
import { battleBonus } from '../src/core/run/places';
import { choiceHidden, eventChoices, rollPlace } from '../src/core/run/places';
import type { Draft } from '../src/core/run/draft';
import { applyAction, newRun } from '../src/core/run/run';
import type { OwnedUnit, PlayerAction, RunState } from '../src/core/run/types';
import { ctx } from './helpers';

/** Spec 0109: events with 2 to 4 cards, and the outcomes they are built from. */

const unit = (uid: number, def: string, slot: OwnedUnit['slot'], items: string[] = []): OwnedUnit => ({
  uid,
  def,
  items,
  bonus: {},
  slot,
});
const board = (x: number) => ({ kind: 'board' as const, x, y: 6 });
const bench = (index: number) => ({ kind: 'bench' as const, index });

function at(event: string, over: Partial<RunState> = {}): RunState {
  const s = newRun(ctx, 7);
  const node = Object.values(s.map.nodes).find((n) => n.type === 'event')!;
  return {
    ...s,
    gold: 20,
    units: [unit(1, 'genin', board(0)), unit(2, 'squire', board(1)), unit(3, 'raider', bench(0))],
    ...over,
    phase: { kind: 'event', node: node.id, event, chosen: null },
  };
}

function ok(s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

/** The index of the card whose label starts with `head`. */
function card(s: RunState, head: string): number {
  if (s.phase.kind !== 'event') throw new Error('not at an event');
  const i = eventChoices(ctx, s, s.phase).findIndex((c) => c.label.startsWith(head));
  if (i < 0) throw new Error(`no card ${head}`);
  return i;
}

describe('the event pool (spec 0109)', () => {
  it('offers 41 events, each with 2 to 4 cards', () => {
    for (const act of ctx.content.db.acts) {
      expect(act.eventPool.length).toBeGreaterThanOrEqual(41);
      for (const id of act.eventPool) {
        const ev = ctx.content.db.events[id]!;
        const rolled =
          ev.roll?.kind === 'forge' ? 2 : ev.roll?.kind === 'crates' ? (ev.crates?.length ?? 0) : 0;
        const n = ev.choices.length + rolled;
        expect(n, id).toBeGreaterThanOrEqual(2);
        expect(n, id).toBeLessThanOrEqual(4);
      }
    }
  });
});

describe('event outcomes (spec 0109)', () => {
  it('blesses only the picked unit', () => {
    let s = at('training_grounds');
    s = ok(s, { type: 'eventChoose', index: card(s, 'Drill one fighter'), uid: 2 });
    expect(s.gold).toBe(18);
    expect(battleBonus(ctx, s, s.units[1]!).pct?.attackSpeed).toBe(30);
    expect(battleBonus(ctx, s, s.units[0]!).pct?.attackSpeed).toBeUndefined();
  });

  it('blesses only one class, and its card needs that class on the board', () => {
    let s = at('collapsed_mine');
    const i = card(s, 'Send your Vanguards');
    expect(applyAction(ctx, s, { type: 'eventChoose', index: i }).ok).toBe(false);
    s = at('ferry', {
      units: [unit(1, 'squire', board(0)), unit(2, 'rikishi', board(1)), unit(3, 'genin', board(2))],
    });
    s = ok(s, { type: 'eventChoose', index: card(s, 'Build a raft') });
    expect(battleBonus(ctx, s, s.units[0]!).pct?.maxHp).toBe(12);
    expect(battleBonus(ctx, s, s.units[2]!).pct?.maxHp).toBeUndefined();
  });

  it('sells the picked unit for its worth and a bonus, its items kept', () => {
    let s = at('bone_market', {
      units: [unit(1, 'genin', board(0)), unit(2, 'rikishi', bench(0), ['whetstone'])],
    });
    s = ok(s, { type: 'eventChoose', index: card(s, 'Transfer a recruit'), uid: 2 });
    expect(s.units.map((u) => u.uid)).toEqual([1]);
    expect(s.gold).toBe(20 + 2 * ctx.config.units.goldPerCost + 4);
    expect(s.inventory).toContain('whetstone');
  });

  it('copies the picked unit', () => {
    let s = at('mirror_pool');
    s = ok(s, { type: 'eventChoose', index: card(s, 'Gaze into it'), uid: 3 });
    expect(s.units.filter((u) => u.def === 'raider').length).toBe(2);
    expect(s.health).toBe(ctx.config.run.health - 15);
  });

  it('gambles on the events stream and says how it went', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
      let s = { ...at('dice_den'), seed, rng: newRun(ctx, seed).rng };
      s = ok(s, { type: 'eventChoose', index: card(s, 'Bet 6 gold') });
      if (s.phase.kind !== 'event') throw new Error('left the event');
      seen.add(s.phase.fought ?? 'none');
      expect([14, 26]).toContain(s.gold);
      expect(s.gold === 26).toBe(s.phase.fought === 'won');
    }
    expect(seen).toEqual(new Set(['won', 'lost']));
  });

  it('leaves omens: a curse after each fight, a shop tax, a skipped battle', () => {
    let s = at('cursed_hoard');
    s = ok(s, { type: 'eventChoose', index: card(s, 'Fill your pockets') });
    expect(s.omens).toEqual([{ kind: 'tithe', health: -3, fights: 3 }]);
    s = at('ferry');
    s = ok(s, { type: 'eventChoose', index: card(s, 'Pay the ferryman') });
    expect(s.omens).toEqual([{ kind: 'skip' }]);
    s = ok(s, { type: 'leaveNode' });
    const next = s.map.nodes[s.path.at(-1)!]!.next.map((id) => s.map.nodes[id]!);
    const battle = Object.values(s.map.nodes).find((n) => n.type === 'battle' && next.includes(n));
    if (battle) {
      s = ok(s, { type: 'chooseNode', node: battle.id });
      expect(s.phase).toMatchObject({ kind: 'event', event: 'sailed_past' });
      expect(s.omens).toBeUndefined();
    }
  });

  it('spends a tithe after a march fight, never below 1 health', () => {
    const s0 = at('cursed_hoard', { health: 4, omens: [{ kind: 'tithe', health: -3, fights: 2 }] });
    const node = Object.values(s0.map.nodes).find((n) => n.type === 'battle')!;
    let s: RunState = { ...s0, phase: { kind: 'prepare', node: node.id, enemy: [], attempt: 0 } };
    s = ok(s, { type: 'startBattle' });
    s = ok(s, { type: 'finishBattle' });
    expect(s.health).toBe(1);
    expect(s.omens).toEqual([{ kind: 'tithe', health: -3, fights: 1 }]);
  });

  it('starts a duel with the picked unit against the event’s foe', () => {
    let s = at('bridge_toll');
    s = ok(s, { type: 'eventChoose', index: card(s, 'Duel the giant'), uid: 1 });
    expect(s.phase).toMatchObject({ kind: 'battle', context: 'eventDuel' });
    if (s.phase.kind !== 'battle') throw new Error('no battle');
    expect(s.phase.input.player.map((p) => p.def)).toEqual(['genin']);
    expect(s.phase.input.enemy.map((p) => p.def)).toEqual(['fallen_knight']);
    const won = s.phase.won;
    const gold = s.gold;
    s = ok(s, { type: 'finishBattle' });
    expect(s.phase).toMatchObject({ kind: 'event', fought: won ? 'won' : 'lost' });
    expect(s.gold).toBe(gold);
    if (won) expect(s.inventory.length).toBe(1);
    else expect(s.units.find((u) => u.uid === 1)?.wounded).toBeDefined();
  });

  it('opens a prepare screen for an event fight, paid by its win outcomes', () => {
    let s = at('rival_warband');
    s = ok(s, { type: 'eventChoose', index: card(s, 'Challenge them') });
    expect(s.phase).toMatchObject({ kind: 'prepare', context: 'eventFight', chosen: true });
  });

  it('shows the boss of the act on the map', () => {
    let s = at('siege_camp');
    s = ok(s, { type: 'eventChoose', index: card(s, 'Read the orders') });
    const boss = Object.values(s.map.nodes).find((n) => n.type === 'boss')!;
    expect(s.scouted[boss.id]).toMatchObject({ kind: 'enemy' });
  });

  it('rolls the forge’s cards from what you own', () => {
    const recipe = ctx.content.db.recipes[0]!;
    const [a] = recipe.inputs;
    const s = structuredClone({ ...at('old_forge'), inventory: [a!, recipe.output] }) as Draft;
    const node = Object.values(s.map.nodes).find((n) => n.type === 'event')!;
    const rolled = rollPlace(ctx, s, ctx.content.db.events.old_forge!, node);
    if (rolled?.kind !== 'forge') throw new Error('no forge roll');
    expect(rolled.finish?.from).toBe(a);
    expect(
      ctx.content.db.recipes.some((r) => r.output === rolled.finish?.into && r.inputs.includes(a!)),
    ).toBe(true);
    expect(rolled.melt).toEqual({ from: recipe.output, into: [...recipe.inputs] });
    const empty = rollPlace(
      ctx,
      structuredClone({ ...s, inventory: [] }),
      ctx.content.db.events.old_forge!,
      node,
    );
    expect(empty).toEqual({ kind: 'forge', finish: null, melt: null });
  });

  it('melts a combined item into its parts', () => {
    const recipe = ctx.content.db.recipes[0]!;
    const base = at('old_forge', { inventory: [recipe.output] });
    const s: RunState = {
      ...base,
      phase: {
        kind: 'event',
        node: base.phase.kind === 'event' ? base.phase.node : 'n0',
        event: 'old_forge',
        chosen: null,
        rolled: { kind: 'forge', finish: null, melt: { from: recipe.output, into: [...recipe.inputs] } },
      },
    };
    expect(applyAction(ctx, s, { type: 'eventChoose', index: 0 }).ok).toBe(false);
    const r = ok(s, { type: 'eventChoose', index: card(s, 'Melt it down') });
    expect([...r.inventory].sort()).toEqual([...recipe.inputs].sort());
  });

  it('lets a Marksman peek into one sealed crate, then the crates stay to choose from', () => {
    const base = at('sealed_crates', { units: [unit(1, 'foot_archer', board(0))] });
    const s: RunState = {
      ...base,
      phase: {
        kind: 'event',
        node: base.phase.kind === 'event' ? base.phase.node : 'n0',
        event: 'sealed_crates',
        chosen: null,
        rolled: { kind: 'crates', order: [2, 0, 1] },
      },
    };
    const choices = eventChoices(ctx, s, s.phase as never);
    expect(choices.length).toBe(4);
    expect(choices.slice(0, 3).every((c) => c.sealed)).toBe(true);
    const r = ok(s, { type: 'eventChoose', index: 3 });
    expect(r.phase).toMatchObject({ kind: 'event', chosen: null, rolled: { kind: 'crates' } });
    const after = eventChoices(ctx, r, r.phase as never);
    expect(after.length).toBe(3);
    expect(after.filter((c) => c.sealed === false).length).toBe(1);
    // The first card holds crate 2, the wolf.
    const opened = ok(r, { type: 'eventChoose', index: 0 });
    expect(opened.health).toBe(ctx.config.run.health - 12);
  });
});

describe('an event’s result (spec 0109)', () => {
  it('lists what the choice came to: gold, items, blessings and omens', () => {
    let s = at('smugglers_cart');
    s = ok(s, { type: 'eventChoose', index: card(s, 'Take two crates') });
    if (s.phase.kind !== 'event') throw new Error('left the event');
    expect(s.phase.came?.items.length).toBe(2);
    expect(s.phase.came?.omens).toEqual([{ kind: 'tithe', gold: -2, fights: 3 }]);
    s = at('training_grounds');
    s = ok(s, { type: 'eventChoose', index: card(s, 'Drill one fighter'), uid: 1 });
    if (s.phase.kind !== 'event') throw new Error('left the event');
    expect(s.phase.came).toMatchObject({
      gold: -2,
      blessed: [{ who: 'genin', stats: { pct: { attackSpeed: 30 } } }],
    });
  });
});

describe('the Alchemist buys only common items (2026-12-27)', () => {
  const items = Object.values(ctx.content.db.items);
  const [a, b] = items.filter((i) => i.tier === 1).map((i) => i.id) as [string, string];
  const rare = items.find((i) => i.tier === 2)!.id;
  const head = 'Sell her your spares';
  const hidden = (s: RunState): boolean => {
    if (s.phase.kind !== 'event') throw new Error('not at an event');
    return choiceHidden(ctx, s, eventChoices(ctx, s, s.phase)[card(s, head)]!);
  };

  it('hides the card, and refuses the choice, with no common item', () => {
    for (const s of [
      at('alchemist', { inventory: [] }),
      at('alchemist', { inventory: [rare], units: [unit(1, 'genin', board(0), [rare])] }),
    ]) {
      expect(hidden(s)).toBe(true);
      expect(applyAction(ctx, s, { type: 'eventChoose', index: card(s, head) }).ok).toBe(false);
    }
  });

  it('takes a loose common item first, never a better one', () => {
    let s = at('alchemist', { inventory: [rare, a, rare], units: [unit(1, 'genin', board(0), [b])] });
    expect(hidden(s)).toBe(false);
    s = ok(s, { type: 'eventChoose', index: card(s, head) });
    expect(s.inventory).toEqual([rare, rare]);
    expect(s.units[0]!.items).toEqual([b]);
    expect(s.gold).toBe(28);
  });

  it('takes a worn common item when none is loose', () => {
    let s = at('alchemist', { inventory: [rare], units: [unit(1, 'genin', board(0), [rare, b])] });
    expect(hidden(s)).toBe(false);
    s = ok(s, { type: 'eventChoose', index: card(s, head) });
    expect(s.inventory).toEqual([rare]);
    expect(s.units[0]!.items).toEqual([rare]);
  });
});
