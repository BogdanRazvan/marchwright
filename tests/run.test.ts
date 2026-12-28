import { describe, expect, it } from 'vitest';
import { availableNodes } from '../src/core/map/generate';
import { craftOptions, previewEquip } from '../src/core/run/items';
import { boardUnits } from '../src/core/run/roster';
import { applyAction, battleEndsRun, eventHealthCost, healthLoss, newRun } from '../src/core/run/run';
import type { OwnedUnit, PlayerAction, RunState } from '../src/core/run/types';
import { loadSave, serializeSave } from '../src/core/run/save';
import { playRun } from '../src/tools/bot';
import { contentDb, createGameCtx } from '../src/content';
import { hashSeed } from '../src/core/rng';

const ctx = createGameCtx();

function ok(s: RunState, a: PlayerAction, c = ctx): RunState {
  const r = applyAction(c, s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
}

function err(s: RunState, a: PlayerAction, c = ctx): string {
  const r = applyAction(c, s, a);
  if (r.ok) throw new Error(`${a.type} unexpectedly succeeded`);
  return r.error;
}

/** A run past the draft, on the map, with a custom roster. */
function withRoster(units: Omit<OwnedUnit, 'uid'>[], patch: Partial<RunState> = {}): RunState {
  const s = newRun(ctx, 123);
  return {
    ...s,
    // Back on the map before the first node: newRun opens on the first fight.
    phase: { kind: 'map' },
    path: [],
    recruitRow: null,
    units: units.map((u, i) => ({ ...u, uid: i + 1 })),
    nextUid: units.length + 1,
    ...patch,
  };
}

const bench = (index: number) => ({ kind: 'bench' as const, index });
const unit = (
  def: string,
  slot: OwnedUnit['slot'],
  extra: Partial<OwnedUnit> = {},
): Omit<OwnedUnit, 'uid'> => ({
  def,
  items: [],
  bonus: {},
  slot,
  ...extra,
});

describe('run flow', () => {
  it('opens on the board of the single floor-1 battle, with no units and the recruit row', () => {
    let s = newRun(ctx, 1);
    if (s.phase.kind !== 'prepare') throw new Error('expected the first fight');
    expect(s.units).toHaveLength(0);
    expect(s.health).toBe(100);
    // Floor 1 is one battle; the way forward is picked after it.
    expect(s.map.start).toEqual([s.phase.node]);
    expect(Object.values(s.map.nodes).filter((n) => n.floor === 1)).toHaveLength(1);
    expect(s.map.nodes[s.phase.node]?.type).toBe('battle');
    expect(s.map.nodes[s.phase.node]!.next.length).toBeGreaterThan(1);
    expect(s.path).toEqual([s.phase.node]);
    expect(err(s, { type: 'startBattle' })).toMatch(/at least one unit/);
    const row = s.recruitRow!;
    // Recruits go straight onto the board while it has room.
    const cheap = row.offers.findIndex((o) => o.cost <= s.gold);
    s = ok(s, { type: 'recruitBuy', index: cheap });
    expect(boardUnits(s)).toHaveLength(1);
    s = ok(s, { type: 'startBattle' });
    expect(s.phase.kind).toBe('battle');
  });

  it('a recruit waits on the bench once the board is full', () => {
    const s = withRoster(
      [
        unit('squire', { kind: 'board', x: 2, y: 4 }),
        unit('genin', { kind: 'board', x: 3, y: 4 }),
        unit('foot_archer', { kind: 'board', x: 3, y: 7 }),
      ],
      { path: [] },
    );
    let r = ok(s, { type: 'chooseNode', node: availableNodes(s.map, s.path)[0]! });
    r = { ...r, gold: 20 };
    const i = r.recruitRow!.offers.findIndex((o) => !['squire', 'genin', 'foot_archer'].includes(o.id));
    r = ok(r, { type: 'recruitBuy', index: i });
    expect(boardUnits(r)).toHaveLength(3);
    expect(r.units.filter((u) => u.slot.kind === 'bench')).toHaveLength(1);
  });

  it('only allows moving to connected nodes', () => {
    let s = { ...newRun(ctx, 2), phase: { kind: 'map' as const }, path: [] };
    const far = Object.values(s.map.nodes).find((n) => n.floor === 3)!;
    expect(err(s, { type: 'chooseNode', node: far.id })).toMatch(/not reachable/);
    const first = availableNodes(s.map, s.path)[0]!;
    s = ok(s, { type: 'chooseNode', node: first }) as typeof s;
    expect(s.phase.kind).toBe('prepare'); // floor 1 is always a battle
  });

  // Slow when the full suite runs in parallel (three acts since spec 0118).
  it('is deterministic: same seed and decisions give the same run', { timeout: 20_000 }, () => {
    const a = playRun(ctx, newRun(ctx, 77)).final;
    const b = playRun(ctx, newRun(ctx, 77)).final;
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('losing a battle costs a life and still offers a unit, but no gold', () => {
    let s = withRoster([unit('squire', { kind: 'board', x: 0, y: 6 })]);
    const node = s.map.start[0]!;
    s = ok(s, { type: 'chooseNode', node });
    const gold = s.gold;
    // Make the enemy overwhelming so we lose.
    if (s.phase.kind !== 'prepare') throw new Error('expected prepare');
    s = {
      ...s,
      phase: {
        ...s.phase,
        enemy: s.phase.enemy.map((e) => ({ ...e, star: 3, items: ['titan_heart', 'giantslayer'] })),
      },
    };
    s = ok(s, { type: 'startBattle' });
    expect(s.phase.kind === 'battle' && s.phase.won).toBe(false);
    const loss = s.phase.kind === 'battle' ? s.phase.loss : null;
    expect(loss?.total).toBeGreaterThan(0);
    // Health to spare: the end card says Defeat, not You lost.
    expect(battleEndsRun(ctx, s)).toBe(false);
    s = ok(s, { type: 'finishBattle' });
    expect(s.health).toBe(100 - (loss?.total ?? 0));
    // No reward screen (spec 0037): the loss gold is paid and the map comes back.
    expect(s.gold).toBe(gold + ctx.config.economy.recruit.lossGold);
    expect(s.phase.kind).toBe('map');
    // The first loss starts a streak but pays no streak gold (spec 0098).
    expect(s.lossStreak).toBe(1);
    expect(s.stats.healthLostByFloor[1]).toBe(loss?.total);
  });

  // Spec 0098: a loss right after a loss pays lossStreakGold more; a win clears the streak.
  function fightFirstNode(streak: number, win: boolean): { before: RunState; after: RunState } {
    let s = withRoster([unit('squire', { kind: 'board', x: 0, y: 6 })], { lossStreak: streak });
    s = ok(s, { type: 'chooseNode', node: s.map.start[0]! });
    if (s.phase.kind !== 'prepare') throw new Error('expected prepare');
    const enemy = win
      ? []
      : s.phase.enemy.map((e) => ({ ...e, star: 3, items: ['titan_heart', 'giantslayer'] }));
    s = { ...s, phase: { ...s.phase, enemy } };
    const before = ok(s, { type: 'startBattle' });
    expect(before.phase.kind === 'battle' && before.phase.won).toBe(win);
    return { before, after: ok(before, { type: 'finishBattle' }) };
  }

  it('a second loss in a row pays the loss streak gold, and a third too', () => {
    const rc = ctx.config.economy.recruit;
    for (const streak of [1, 2]) {
      const { before, after } = fightFirstNode(streak, false);
      const reward = before.phase.kind === 'battle' ? before.phase.reward : null;
      expect(reward?.lossStreak).toBe(rc.lossStreakGold);
      expect(after.gold).toBe(before.gold + rc.lossGold + rc.lossStreakGold);
      expect(after.lossStreak).toBe(streak + 1);
    }
  });

  it('a win clears the loss streak', () => {
    const { after } = fightFirstNode(2, true);
    expect(after.lossStreak).toBeUndefined();
  });

  it('losing to the boss ends the run regardless of health', () => {
    let s = withRoster([unit('squire', { kind: 'board', x: 0, y: 6 })]);
    const pre = Object.values(s.map.nodes).find((n) => n.floor === s.map.floors - 1)!;
    s = { ...s, path: [pre.id] };
    s = ok(s, { type: 'chooseNode', node: s.map.boss });
    expect(s.phase.kind).toBe('prepare');
    s = ok(s, { type: 'startBattle' });
    expect(battleEndsRun(ctx, s)).toBe(true);
    s = ok(s, { type: 'finishBattle' });
    expect(s.phase).toEqual({ kind: 'ended', outcome: 'defeat' });
  });

  it('zero health ends the run', () => {
    let s = withRoster([unit('squire', { kind: 'board', x: 0, y: 6 })], { health: 1 });
    s = ok(s, { type: 'chooseNode', node: s.map.start[0]! });
    if (s.phase.kind !== 'prepare') throw new Error('expected prepare');
    s = { ...s, phase: { ...s.phase, enemy: s.phase.enemy.map((e) => ({ ...e, star: 3 })) } };
    s = ok(s, { type: 'startBattle' });
    expect(battleEndsRun(ctx, s)).toBe(true);
    s = ok(s, { type: 'finishBattle' });
    expect(s.phase).toEqual({ kind: 'ended', outcome: 'defeat' });
  });

  it('enforces team size on the board', () => {
    let s = withRoster([
      unit('genin', { kind: 'board', x: 0, y: 4 }),
      unit('squire', { kind: 'board', x: 1, y: 4 }),
      unit('foot_archer', { kind: 'board', x: 2, y: 4 }),
      unit('monk', bench(0)),
    ]);
    expect(err(s, { type: 'moveUnit', uid: 4, to: { kind: 'board', x: 3, y: 4 } })).toMatch(/Board is full/);
    // Swapping with a board unit is fine.
    s = ok(s, { type: 'moveUnit', uid: 4, to: { kind: 'board', x: 0, y: 4 } });
    expect(s.units.find((u) => u.uid === 1)?.slot).toEqual(bench(0));
    expect(err(s, { type: 'moveUnit', uid: 1, to: { kind: 'board', x: 0, y: 1 } })).toMatch(/player cell/);
  });

  it('rest: heal, or bless the board for a few fights (spec 0108)', () => {
    const base = withRoster([unit('genin', { kind: 'board', x: 0, y: 4 }), unit('squire', bench(0))], {
      health: 50,
    });
    const node = Object.values(base.map.nodes).find((n) => n.type === 'rest')!;
    const resting: RunState = { ...base, phase: { kind: 'rest', node: node.id } };
    expect(ok(resting, { type: 'restChoose', choice: 'heal' }).health).toBe(70);
    // Never above the most.
    expect(ok({ ...resting, health: 95 }, { type: 'restChoose', choice: 'heal' }).health).toBe(100);
    const boosted = ok(resting, { type: 'restChoose', choice: 'boost' });
    expect(boosted.blessings?.[0]?.stats.pct?.maxHp).toBe(8);
    expect(boosted.units[0]?.bonus).toEqual({});
    expect(err({ ...resting, health: 100 }, { type: 'restChoose', choice: 'heal' })).toMatch(/full health/);
  });

  it('events apply outcomes and require a choice before leaving', () => {
    let s = withRoster([unit('genin', bench(0))], { gold: 3 });
    const node = Object.values(s.map.nodes).find((n) => n.type === 'event')!;
    s = { ...s, phase: { kind: 'event', node: node.id, event: 'cursed_hoard', chosen: null } };
    expect(err(s, { type: 'leaveNode' })).toMatch(/choice/);
    s = ok(s, { type: 'eventChoose', index: 0 });
    expect(s.gold).toBe(12);
    // The curse waits for the fights ahead (spec 0109).
    expect(s.omens).toEqual([{ kind: 'tithe', health: -3, fights: 3 }]);
    s = ok(s, { type: 'leaveNode' });
    expect(s.phase.kind).toBe('map');
    const shrine: RunState = {
      ...s,
      gold: 1,
      phase: { kind: 'event', node: node.id, event: 'wayside_shrine', chosen: null },
    };
    expect(err(shrine, { type: 'eventChoose', index: 0 })).toMatch(/gold/);
  });

  it('team size grows by one every three floors up to seven', async () => {
    const { teamSizeAt } = await import('../src/core/run/roster');
    expect([1, 3, 4, 6, 7, 10, 13, 15].map((f) => teamSizeAt(ctx, f))).toEqual([3, 3, 4, 4, 5, 6, 7, 7]);
  });
});

describe('battle seed (spec 0034)', () => {
  const ready = (): RunState => {
    const s = withRoster([unit('squire', { kind: 'board', x: 3, y: 6 })]);
    return ok(s, { type: 'chooseNode', node: s.map.start[0]! });
  };
  const seedOf = (s: RunState): number => (s.phase.kind === 'battle' ? s.phase.input.seed : -1);

  it('uses the seed the action carries', () => {
    expect(seedOf(ok(ready(), { type: 'startBattle', seed: 987654 }))).toBe(987654);
  });

  it('falls back to the run seed, node and attempt without one', () => {
    const s = ready();
    if (s.phase.kind !== 'prepare') throw new Error('expected prepare');
    expect(seedOf(ok(s, { type: 'startBattle' }))).toBe(
      hashSeed(s.seed, 'battle', s.phase.node, s.phase.attempt),
    );
  });
});

describe('recruiting before the battle (spec 0037)', () => {
  function prepared(gold: number, extra: Partial<RunState> = {}): RunState {
    const base = withRoster([unit('genin', bench(0))], { gold, ...extra });
    const node = base.map.start[0]!;
    return {
      ...base,
      recruitRow: {
        locked: false,
        offers: [
          { id: 'squire', cost: 1, sold: false },
          { id: 'scout', cost: 2, sold: false },
          { id: 'daimyo', cost: 3, sold: false },
        ],
      },
      phase: { kind: 'prepare', node, enemy: [], attempt: 0 },
    };
  }

  it('entering a battle node rolls a row of 1 star units priced at their cost', () => {
    let s = withRoster([unit('squire', { kind: 'board', x: 3, y: 6 })]);
    s = ok(s, { type: 'chooseNode', node: s.map.start[0]! });
    expect(s.recruitRow?.offers).toHaveLength(ctx.config.economy.recruit.offerSize);
    for (const o of s.recruitRow?.offers ?? [])
      expect(ctx.content.db.units[o.id]).toMatchObject({ stars: 1, cost: o.cost });
  });

  it('buys several units with gold', () => {
    let s = ok(prepared(3), { type: 'recruitBuy', index: 0 });
    s = ok(s, { type: 'recruitBuy', index: 1 });
    expect(s.units.map((u) => u.def).sort()).toEqual(['genin', 'scout', 'squire']);
    expect(s.gold).toBe(0);
    expect(err(s, { type: 'recruitBuy', index: 2 })).toMatch(/gold/);
    expect(err(s, { type: 'recruitBuy', index: 0 })).toMatch(/Already/);
  });

  it('only before a battle', () => {
    const s = { ...prepared(5), phase: { kind: 'map' as const } };
    expect(err(s, { type: 'recruitBuy', index: 0 })).toMatch(/Nothing to recruit/);
  });

  it('rerolls for a gold and unlocks', () => {
    let s = ok(prepared(3), { type: 'recruitLock' });
    s = ok(s, { type: 'recruitReroll' });
    expect(s.gold).toBe(2);
    expect(s.recruitRow?.locked).toBe(false);
    expect(s.recruitRow?.offers).toHaveLength(ctx.config.economy.recruit.offerSize);
  });

  it('a locked row comes back once at the next battle, then a fresh one', () => {
    let s = withRoster([unit('squire', { kind: 'board', x: 3, y: 6 })]);
    const first = s.map.start[0]!;
    s = ok(s, { type: 'chooseNode', node: first });
    s = { ...s, gold: 10 };
    s = ok(ok(s, { type: 'recruitBuy', index: 0 }), { type: 'recruitLock' });
    const row = s.recruitRow!.offers;
    // Back on the map, then the next battle node.
    const next = availableNodes(s.map, s.path)
      .map((id) => s.map.nodes[id]!)
      .find((n) => n.type === 'battle')!;
    s = { ...s, phase: { kind: 'map' } };
    const again = ok(s, { type: 'chooseNode', node: next.id });
    expect(again.recruitRow?.offers).toEqual(row);
    expect(again.recruitRow?.locked).toBe(false);
    expect(again.recruitRow?.offers[0]?.sold).toBe(true);
  });

  it("a win pays the battle gold plus the floor's win gold", () => {
    const rc = ctx.config.economy.recruit;
    let s = withRoster([
      unit('iron_shogun', { kind: 'board', x: 2, y: 4 }),
      unit('ashen_marshal', { kind: 'board', x: 3, y: 4 }),
      unit('daimyo', { kind: 'board', x: 2, y: 6 }),
    ]);
    s = ok(s, { type: 'chooseNode', node: s.map.start[0]! });
    const gold = s.gold;
    s = ok(s, { type: 'startBattle' });
    if (s.phase.kind !== 'battle') throw new Error('expected battle');
    expect(s.phase.won).toBe(true);
    expect(s.phase.reward).toEqual({ gold: ctx.config.economy.battleGold + rc.winGold.base, item: null });
    s = ok(s, { type: 'finishBattle' });
    expect(s.phase.kind).toBe('map');
    expect(s.gold).toBe(gold + ctx.config.economy.battleGold + rc.winGold.base);
  });

  it('every second won battle leaves a common item, and the count starts over', () => {
    const { battleItemEvery: every, battleItemTier: tier } = ctx.config.economy;
    const fight = (dryWins: number) => {
      let s = withRoster([unit('squire', { kind: 'board', x: 0, y: 6 })], { dryWins });
      s = ok(s, { type: 'chooseNode', node: s.map.start[0]! });
      if (s.phase.kind !== 'prepare') throw new Error('expected prepare');
      s = ok({ ...s, phase: { ...s.phase, enemy: [] } }, { type: 'startBattle' });
      return { before: s, after: ok(s, { type: 'finishBattle' }) };
    };
    const first = fight(every - 2);
    expect(first.after.inventory).toEqual(first.before.inventory);
    expect(first.after.dryWins).toBe(every - 1);
    const second = fight(every - 1);
    const got = second.after.inventory.slice(second.before.inventory.length);
    expect(got).toHaveLength(1);
    expect(ctx.content.db.items[got[0]!]?.tier).toBe(tier);
    expect(second.after.dryWins).toBeUndefined();
  });

  // Spec 0153, AC-19: what the count of won battles passes over, and what starts it again.
  describe('the count toward the next item (AC-19)', () => {
    const { battleItemEvery: every } = ctx.config.economy;
    const squire = [unit('squire', { kind: 'board', x: 0, y: 6 })];
    /** Fights one place of `type`, won or lost, from a run with `patch`. */
    const fightAt = (type: 'battle' | 'elite', won: boolean, patch: Partial<RunState>) => {
      const s0 = withRoster(squire, patch);
      const node = Object.values(s0.map.nodes).find((n) => n.type === type && !n.branch)!;
      const from = Object.values(s0.map.nodes).find((n) => n.next.includes(node.id));
      let s = ok({ ...s0, path: from ? [from.id] : [] }, { type: 'chooseNode', node: node.id });
      if (s.phase.kind !== 'prepare') throw new Error('expected prepare');
      const enemy = won
        ? []
        : s.phase.enemy.map((e) => ({ ...e, bonus: { flat: { maxHp: 1e6, attackDamage: 1e5 } } }));
      s = ok({ ...s, phase: { ...s.phase, enemy } }, { type: 'startBattle' });
      if (s.phase.kind !== 'battle') throw new Error('expected battle');
      expect(s.phase.won).toBe(won);
      return { reward: s.phase.reward, node, after: ok(s, { type: 'finishBattle' }) };
    };

    it('a loss leaves nothing, and neither adds to the count nor resets it', () => {
      const { reward, after } = fightAt('battle', false, { dryWins: every - 1 });
      expect(reward.item).toBeNull();
      expect(after.dryWins).toBe(every - 1);
    });

    it('a won elite does not count', () => {
      expect(fightAt('elite', true, { dryWins: every - 1 }).after.dryWins).toBe(every - 1);
      expect(fightAt('elite', true, {}).after.dryWins).toBeUndefined();
    });

    it('an item an event promised comes alone, and the count starts over', () => {
      for (const dryWins of [0, every - 1]) {
        const { reward, after } = fightAt('battle', true, {
          dryWins,
          omens: [{ kind: 'harder', on: 'battle', budgetMult: 1, gold: 0, itemTier: 2 }],
        });
        expect(ctx.content.db.items[reward.item!]?.tier).toBe(2);
        expect(after.inventory).toEqual([reward.item]);
        expect(after.dryWins).toBeUndefined();
      }
    });

    it('carries into the next act', () => {
      const s = withRoster(squire, { dryWins: every - 1, phase: { kind: 'actCleared', act: 0 } });
      const next = ok(s, { type: 'leaveNode' });
      expect(next.act).toBe(1);
      expect(next.dryWins).toBe(every - 1);
    });

    it('is kept in the save, and a save from before it starts at zero', () => {
      const load = (patch: Partial<RunState>): RunState => {
        const back = loadSave(ctx, serializeSave(withRoster(squire, patch), 0));
        if (!back.ok) throw new Error('did not load');
        return back.run;
      };
      expect(load({ dryWins: every - 1 }).dryWins).toBe(every - 1);
      const old = load({});
      expect(old.dryWins).toBeUndefined();
      expect(fightAt('battle', true, { dryWins: old.dryWins ?? 0 }).reward.item).toBeNull();
    });
  });
});

describe('evolution', () => {
  const innWith = (s: RunState, id: string): RunState => {
    const node = Object.values(s.map.nodes).find((n) => n.type === 'inn')!;
    return {
      ...s,
      phase: {
        kind: 'inn',
        node: node.id,
        offers: [{ kind: 'unit', id, price: 3, sold: false }],
        slot: { price: 99, sold: true },
      },
    };
  };

  it('three copies become a choice of two new units that keep faction and class', () => {
    // No line forks today, so give the scout a second option for this test (a priest of its class).
    const two = createGameCtx({
      ...contentDb,
      units: {
        ...contentDb.units,
        scout: { ...contentDb.units.scout!, evolvesInto: ['knight', 'blade_priest'] },
        blade_priest: {
          ...contentDb.units.priest!,
          id: 'blade_priest',
          class: 'blade',
          evolvesInto: [],
          lineEnds: true,
        },
      },
    });
    let s = withRoster(
      [
        unit(
          'scout',
          { kind: 'board', x: 2, y: 4 },
          { items: ['whetstone', 'iron_plate'], bonus: { pct: { maxHp: 8 } } },
        ),
        unit('scout', bench(0), {
          items: ['heartstone', 'focus_shard'],
          bonus: { pct: { maxHp: 8 } },
        }),
      ],
      { gold: 10 },
    );
    s = ok(innWith(s, 'scout'), { type: 'innBuy', index: 0 }, two);
    expect(s.evolution?.from).toBe('scout');
    expect(s.evolution?.options).toEqual(['knight', 'blade_priest']);
    // Nothing else can happen until the player chooses.
    expect(err(s, { type: 'leaveNode' }, two)).toMatch(/evolution/);
    s = ok(s, { type: 'chooseEvolution', index: 1 }, two);
    expect(s.evolution).toBeNull();
    expect(s.units).toHaveLength(1);
    const m = s.units[0]!;
    expect(m.def).toBe('blade_priest');
    const d = two.content.db.units[m.def]!;
    expect([d.faction, d.class, d.stars]).toEqual(['templars', 'blade', 2]);
    expect(m.slot).toEqual({ kind: 'board', x: 2, y: 4 }); // stays where the board copy was
    expect(m.items).toEqual(['whetstone', 'iron_plate', 'heartstone']);
    expect(s.inventory).toEqual(['focus_shard']);
    expect(m.bonus.pct?.maxHp).toBe(16);
    expect(s.stats.unitsEvolved).toEqual(['blade_priest']);
  });

  it('nine 1 star units make one 3 star unit, three at a time', () => {
    const def = 'squire';
    const freeBench = (s: RunState): number[] => {
      const used = new Set(s.units.flatMap((u) => (u.slot.kind === 'bench' ? [u.slot.index] : [])));
      return [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !used.has(i));
    };
    let s = withRoster([unit(def, bench(0)), unit(def, bench(1))], { gold: 60 });
    let bought = 2;
    for (let round = 0; round < 3; round++) {
      if (round > 0) {
        const [a, b] = freeBench(s);
        s = {
          ...s,
          units: [
            ...s.units,
            { ...unit(def, bench(a!)), uid: s.nextUid },
            { ...unit(def, bench(b!)), uid: s.nextUid + 1 },
          ],
          nextUid: s.nextUid + 2,
        };
        bought += 2;
      }
      s = ok(innWith(s, def), { type: 'innBuy', index: 0 });
      bought++;
      // One upgrade option evolves at once; two wait for the player's pick.
      while (s.evolution) s = ok(s, { type: 'chooseEvolution', index: 0 });
    }
    // The third 2 star made three of a kind and evolved again.
    expect(bought).toBe(9);
    expect(s.units).toHaveLength(1);
    expect(ctx.content.db.units[s.units[0]!.def]?.stars).toBe(3);
  });

  it('chains 1 → 2 → 3 stars, and works with a full bench', () => {
    const db = ctx.content.db.units;
    const one = 'squire';
    const two = db[one]!.evolvesInto[0]!;
    const three = db[two]!.evolvesInto[0]!;
    const twos = [0, 1].map((i) => unit(two, bench(i)));
    const ones = [2, 3].map((i) => unit(one, bench(i)));
    const filler = [4, 5, 6, 7].map((i) => unit(i % 2 ? 'foot_archer' : 'monk', bench(i)));
    let s = withRoster([...twos, ...ones, ...filler], { gold: 10 });
    s = ok(innWith(s, one), { type: 'innBuy', index: 0 });
    // Single option lines evolve at once: three 1 stars -> a 2 star (three of those now) -> a 3 star.
    expect(s.evolution).toBeNull();
    const u = s.units.find((x) => x.def === three);
    expect(db[u!.def]?.stars).toBe(3);
    expect(s.units.filter((x) => [one, two].includes(x.def))).toHaveLength(0);
    // 4 star units do not evolve further.
    expect(db.ashen_marshal?.stars).toBe(4);
    expect(db.ashen_marshal?.evolvesInto).toEqual([]);
  });

  it('blocks acquiring with a full bench when nothing evolves', () => {
    const full = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => unit(i % 2 ? 'foot_archer' : 'knight', bench(i)));
    const s = withRoster(full, { gold: 10 });
    expect(err(innWith(s, 'monk'), { type: 'innBuy', index: 0 })).toMatch(/Bench is full/);
  });

  it('selling refunds gold by cost, never more than the copies cost, and returns items', () => {
    const s = ok(
      withRoster([unit('marshal', bench(0), { items: ['whetstone'] }), unit('squire', bench(1))]),
      { type: 'sellUnit', uid: 1 },
    );
    expect(s.gold).toBe(
      ctx.config.run.startingGold +
        Math.max(1, Math.round(3 * ctx.config.units.goldPerCost * ctx.config.units.sellRefund)),
    );
    expect(s.inventory).toEqual(['whetstone']);
  });

  it('buys extra board slots with gold at rising prices', () => {
    let s = withRoster(
      [
        unit('genin', { kind: 'board', x: 0, y: 4 }),
        unit('squire', { kind: 'board', x: 1, y: 4 }),
        unit('foot_archer', { kind: 'board', x: 2, y: 4 }),
        unit('monk', bench(0)),
      ],
      { gold: 15 },
    );
    expect(err(s, { type: 'moveUnit', uid: 4, to: { kind: 'board', x: 3, y: 4 } })).toMatch(/Board is full/);
    const [p1, p2] = ctx.config.run.extraSlotPrices;
    s = ok(s, { type: 'buySlot' });
    expect(s.gold).toBe(15 - p1!);
    expect(s.boughtSlots).toBe(1);
    s = ok(s, { type: 'moveUnit', uid: 4, to: { kind: 'board', x: 3, y: 4 } });
    expect(s.units.filter((u) => u.slot.kind === 'board')).toHaveLength(4);
    if (s.gold < p2!) expect(err(s, { type: 'buySlot' })).toMatch(/gold/);
  });
});

describe('items in the run', () => {
  it('equipping a component onto a unit with a fusable item requires fusing', () => {
    let s = withRoster([unit('genin', bench(0), { items: ['whetstone'] })], {
      inventory: ['heartstone', 'whetstone'],
    });
    const p = previewEquip(ctx, s, 'heartstone', 1);
    expect(p).toEqual({ kind: 'fuse', options: [{ heldIndex: 0, output: 'bloodfang' }] });
    expect(err(s, { type: 'equipItem', inventoryIndex: 0, uid: 1, fuseWith: null })).toMatch(/fuse/);
    s = ok(s, { type: 'equipItem', inventoryIndex: 0, uid: 1, fuseWith: 0 });
    expect(s.units[0]?.items).toEqual(['bloodfang']);
    expect(s.inventory).toEqual(['whetstone']);
    // A tier-2 item has no recipe with a component, so this is a plain equip.
    expect(previewEquip(ctx, s, 'whetstone', 1)).toEqual({ kind: 'equip' });
    s = ok(s, { type: 'equipItem', inventoryIndex: 0, uid: 1, fuseWith: null });
    expect(s.units[0]?.items).toEqual(['bloodfang', 'whetstone']);
  });

  it('respects the three item slots and allows unequipping', () => {
    let s = withRoster([unit('genin', bench(0), { items: ['bloodfang', 'giantslayer', 'titan_heart'] })], {
      inventory: ['echo_charm'],
    });
    expect(previewEquip(ctx, s, 'echo_charm', 1).kind).toBe('blocked');
    s = ok(s, { type: 'unequipItem', uid: 1, itemIndex: 1 });
    expect(s.inventory).toEqual(['echo_charm', 'giantslayer']);
    s = ok(s, { type: 'equipItem', inventoryIndex: 0, uid: 1, fuseWith: null });
    expect(s.units[0]?.items).toEqual(['bloodfang', 'titan_heart', 'echo_charm']);
  });

  it('fuses two inventory items directly', () => {
    const s = ok(
      withRoster([unit('genin', bench(0))], {
        inventory: ['focus_shard', 'whetstone', 'focus_shard'],
      }),
      {
        type: 'fuseInventory',
        a: 0,
        b: 2,
      },
    );
    expect(s.inventory).toEqual(['archmages_orb', 'whetstone']);
  });

  it('crafts from the bench and from what units carry (spec 0101)', () => {
    const start = withRoster(
      [
        unit('genin', bench(0), { items: ['whetstone', 'iron_plate'] }),
        unit('genin', bench(1), { items: ['heartstone'] }),
      ],
      { inventory: ['focus_shard', 'focus_shard', 'heartstone'] },
    );
    // Bench + bench: the result goes on the bench.
    let s = ok(start, {
      type: 'craftItem',
      parts: [
        { kind: 'bench', index: 0 },
        { kind: 'bench', index: 1 },
      ],
    });
    expect(s.inventory).toEqual(['archmages_orb', 'heartstone']);
    // Bench + carried: the result takes the carried part's slot, the loose part is used up.
    s = ok(start, {
      type: 'craftItem',
      parts: [
        { kind: 'bench', index: 2 },
        { kind: 'unit', uid: 1, index: 0 },
      ],
    });
    expect(s.units[0]?.items).toEqual(['bloodfang', 'iron_plate']);
    expect(s.inventory).toEqual(['focus_shard', 'focus_shard']);
    // Carried by two units: the first unit keeps the result, the second loses its part.
    s = ok(start, {
      type: 'craftItem',
      parts: [
        { kind: 'unit', uid: 1, index: 1 },
        { kind: 'unit', uid: 2, index: 0 },
      ],
    });
    expect(s.units[0]?.items).toEqual(['whetstone', 'guardians_oath']);
    expect(s.units[1]?.items).toEqual([]);
    expect(
      err(start, {
        type: 'craftItem',
        parts: [
          { kind: 'bench', index: 0 },
          { kind: 'bench', index: 0 },
        ],
      }),
    ).toMatch(/different items/);
    s = ok(start, {
      type: 'craftItem',
      parts: [
        { kind: 'bench', index: 0 },
        { kind: 'unit', uid: 2, index: 0 },
      ],
    });
    expect(s.units[1]?.items).toEqual(['lifebloom_staff']);
    expect(
      err(start, {
        type: 'craftItem',
        parts: [
          { kind: 'bench', index: 9 },
          { kind: 'unit', uid: 1, index: 1 },
        ],
      }),
    ).toMatch(/No such item/);
  });

  it('crafts a three-part item from the bench and a unit (spec 0102)', () => {
    const start = withRoster([unit('genin', bench(0), { items: ['heartstone', 'thorn_gauntlet'] })], {
      inventory: ['whetstone', 'iron_plate'],
    });
    const opt = craftOptions(ctx, start).find((o) => o.output === 'briar_bastion');
    expect(opt?.parts).toHaveLength(3);
    const s = ok(start, { type: 'craftItem', parts: opt?.parts ?? [] });
    // The first carried part's slot takes the result; the other carried part and the plate are used up.
    expect(s.units[0]?.items).toEqual(['briar_bastion']);
    expect(s.inventory).toEqual(['whetstone']);
  });

  it('lists each item you can make once, from bench and carried items (spec 0101)', () => {
    const s = withRoster([unit('genin', bench(0), { items: ['whetstone'] })], {
      inventory: ['heartstone', 'heartstone'],
    });
    const outs = craftOptions(ctx, s)
      .map((o) => o.output)
      .sort();
    expect(outs).toEqual(['bloodfang', 'titan_heart']);
    expect(craftOptions(ctx, s).find((o) => o.output === 'bloodfang')).toEqual({
      parts: [
        { kind: 'unit', uid: 1, index: 0 },
        { kind: 'bench', index: 0 },
      ],
      output: 'bloodfang',
    });
  });

  it('cannot manage the warband during a battle or after the run', () => {
    const s = withRoster([unit('genin', bench(0))], {
      phase: { kind: 'ended', outcome: 'victory' },
    });
    expect(err(s, { type: 'moveUnit', uid: 1, to: bench(1) })).toMatch(/Cannot manage/);
  });
});

describe('events never take the last of your health', () => {
  const shrine = (health: number): RunState => {
    const s = withRoster([unit('squire', { kind: 'board', x: 3, y: 6 })], { health });
    const node = Object.values(s.map.nodes).find((n) => n.type === 'event')!;
    return { ...s, phase: { kind: 'event', node: node.id, event: 'wayside_shrine', chosen: null } };
  };
  const bloodChoice = ctx.content.db.events.wayside_shrine!.choices.findIndex((c) =>
    c.outcomes.some((o) => o.kind === 'health' && o.amount < 0),
  );
  const cost = eventHealthCost(ctx.content.db.events.wayside_shrine!.choices[bloodChoice]!);

  it('costs 15 health', () => {
    expect(cost).toBe(15);
  });

  it('refuses a choice that would cost the last of your health', () => {
    expect(err(shrine(cost), { type: 'eventChoose', index: bloodChoice })).toMatch(/last of your health/);
  });

  it('lets you walk away only when no choice can be taken', () => {
    const offering = ctx.content.db.events.wayside_shrine!.choices.findIndex(
      (c) => c.requires?.gold !== undefined,
    );
    expect(offering).toBeGreaterThanOrEqual(0);
    // Gold for the offering: a choice is open, so leaving without one is refused.
    expect(err({ ...shrine(cost), gold: 50 }, { type: 'leaveNode' })).toMatch(/choice/);
    // No gold and too little health: nothing can be taken, so the event can be left.
    const free = ctx.content.db.events.wayside_shrine!.choices.every(
      (c) => c.requires?.gold !== undefined || c.outcomes.some((o) => o.kind === 'health' && o.amount < 0),
    );
    if (free) expect(ok({ ...shrine(cost), gold: 0 }, { type: 'leaveNode' }).phase.kind).toBe('map');
  });

  it('allows it with health to spare', () => {
    const s = ok(shrine(cost + 1), { type: 'eventChoose', index: bloodChoice });
    expect(s.health).toBe(1);
    expect(s.phase.kind).toBe('event');
  });
});

describe('the health a lost fight costs (spec 0059 step 1)', () => {
  const s = newRun(ctx, 1);
  const nodeAt = (type: string): string => Object.values(s.map.nodes).find((n) => n.type === type)!.id;
  const enemy = (def: string, survived: boolean) =>
    ({
      uid: 0,
      team: 'enemy',
      def,
      damageDealt: 0,
      damageTaken: 0,
      healing: 0,
      survived,
      hpEnd: survived ? 100 : 0,
    }) as const;
  const loss = ctx.config.run.loss;

  it('floor 1: base plus perStar for each enemy star still standing', () => {
    const star = (d: string): number => ctx.content.db.units[d]!.stars;
    expect([star('squire'), star('marshal')]).toEqual([1, 2]);
    const stats = [
      enemy('squire', true),
      enemy('marshal', true),
      enemy('squire', true),
      enemy('marshal', false),
      { ...enemy('marshal', true), team: 'player' as const },
    ];
    const l = healthLoss(ctx, s, s.map.start[0]!, { stats });
    expect(s.map.nodes[s.map.start[0]!]?.floor).toBe(1);
    const b = loss.floorBase[0]!;
    expect(l).toMatchObject({ base: b, stars: 4, total: b + loss.perStar * 4 });
  });

  it("the spec's example: 1★, 2★, 1★ standing on floor 1 at base 2 and 2 per star costs 10", () => {
    const c = {
      ...ctx,
      config: { ...ctx.config, run: { ...ctx.config.run, loss: { ...loss, floorBase: [2], perStar: 2 } } },
    };
    const stats = [enemy('squire', true), enemy('marshal', true), enemy('squire', true)];
    expect(healthLoss(c, s, s.map.start[0]!, { stats }).total).toBe(10);
  });

  it('a wipe on both sides costs only the base', () => {
    expect(healthLoss(ctx, s, s.map.start[0]!, { stats: [enemy('squire', false)] }).total).toBe(
      loss.floorBase[0],
    );
  });

  it('an elite multiplies, rounded up', () => {
    const node = nodeAt('elite');
    const floor = s.map.nodes[node]!.floor;
    const base = loss.floorBase[floor - 1]!;
    const l = healthLoss(ctx, s, node, { stats: [enemy('squire', true)] });
    const sum = base + loss.perStar;
    expect(l.mult).toBe(loss.eliteMult);
    expect(l.total).toBe(Math.ceil(sum * loss.eliteMult));
    // An odd sum rounds up, never down (with the 1.5 multiplier).
    if (loss.eliteMult === 1.5 && sum % 2 === 1) expect(l.total).toBe(sum * 1.5 + 0.5);
  });

  it('the boss takes all of it', () => {
    expect(healthLoss(ctx, { ...s, health: 37 }, s.map.boss, { stats: [] }).total).toBe(37);
  });

  it('act 2 adds to every base', () => {
    expect(healthLoss(ctx, { ...s, act: 1 }, s.map.start[0]!, { stats: [] }).base).toBe(
      (loss.floorBase[0] ?? 0) + loss.actAdd,
    );
  });
});
