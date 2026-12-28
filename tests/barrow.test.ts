import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';
import type { BattleResult } from '../src/core/battle/types';

/** The Barrow Host (spec 0050): Unrest, Drain, Grave Robber and Grave Mark. */
const noMana = { bonus: { flat: { maxMana: 100000 } } };
const still = { bonus: { flat: { moveSpeed: -100 } } };
const defOf = (r: BattleResult, uid: number): string | undefined =>
  eventsOf(r, 'unitSpawned').find((e) => e.uid === uid)?.def;

describe('the faction', () => {
  it('is a deep trait at 3 and 6 that raises 1, then 4', () => {
    const t = ctx.content.db.traits.barrow!;
    expect(t.thresholds.map((x) => [x.count, x.match ?? 'atLeast', x.rise?.count])).toEqual([
      [3, 'atLeast', 1],
      [6, 'atLeast', 4],
    ]);
  });
});

describe('Unrest', () => {
  // Three Barrow units far back (no mana, so no Dig), a frail ally in front that dies first.
  const team = (front: string, extra = {}) => [
    setup(front, 3, 4, extra),
    setup('barrow_wight', 0, 7, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } }),
    setup('gravedigger', 7, 7, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } }),
    setup('bone_archer', 1, 7, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } }),
  ];
  const unrest = (r: BattleResult) =>
    eventsOf(r, 'risen').filter((e) => ['risen_guard', 'risen_archer'].includes(defOf(r, e.uid) ?? ''));

  it('the first of the team to die rises as a guard if it fought up close', () => {
    const r = battle(team('t_frail'), [setup('t_striker', 3, 3, still)]);
    const frail = uidOf(r, 't_frail');
    const rose = unrest(r).filter((e) => e.from === frail);
    expect(rose).toHaveLength(1);
    expect(defOf(r, rose[0]!.uid)).toBe('risen_guard');
  });

  it('a ranged fallen rises as an archer', () => {
    const r = battle(team('t_archer', { bonus: { pct: { maxHp: -99 } } }), [setup('t_striker', 3, 3, still)]);
    const archer = uidOf(r, 't_archer');
    expect(defOf(r, unrest(r).find((e) => e.from === archer)!.uid)).toBe('risen_archer');
  });

  it('only one rises at 3+', () => {
    const r = battle(team('t_frail'), [
      setup('t_striker', 3, 3),
      setup('t_striker', 2, 3),
      setup('t_striker', 4, 3),
    ]);
    const mine = unrest(r).filter(
      (e) => eventsOf(r, 'unitSpawned').find((s) => s.uid === e.uid)?.team === 'player',
    );
    expect(mine.length).toBeLessThanOrEqual(1);
  });

  it('without 3 Barrow units nothing rises', () => {
    const r = battle(
      [setup('t_frail', 3, 4), setup('barrow_wight', 0, 7, noMana)],
      [setup('t_striker', 3, 3, still)],
    );
    expect(unrest(r)).toEqual([]);
  });
});

describe('skeleton strength (spec 0132)', () => {
  const far = { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } };
  const bonus = (stars: number): number =>
    ([] as number[]).concat(ctx.content.db.traits.barrow!.thresholds[0]!.rise!.skeletonBonusPct as number[])[
      stars - 1
    ]!;
  const healthOf = (r: BattleResult, uid: number): number =>
    eventsOf(r, 'unitSpawned').find((e) => e.uid === uid)!.maxHp;
  const base = (id: string): number => ctx.content.db.units[id]!.stats.maxHp;

  it('grows with the stars of the unit that died', () => {
    const ids = ['shambler', 'ghoul', 'ghast'];
    ids.forEach((id, i) => {
      // Fallen for good at the first blow: no bone pile between the death and the rise.
      const r = battle(
        [
          setup(id, 3, 4, { bonus: { flat: { moveSpeed: -100 }, pct: { maxHp: -99 } } }),
          setup('barrow_wight', 0, 7, far),
          setup('gravedigger', 7, 7, far),
          setup('bone_archer', 1, 7, far),
        ],
        [setup('t_striker', 3, 3, still), setup('t_striker', 2, 3, still), setup('t_striker', 4, 3, still)],
      );
      const rose = eventsOf(r, 'risen').find((e) => e.from === uidOf(r, id));
      expect(rose, id).toBeDefined();
      expect(healthOf(r, rose!.uid)).toBeCloseTo(base('risen_guard') * (1 + bonus(i + 1) / 100), 0);
    });
    expect(bonus(1)).toBeLessThan(bonus(2));
    expect(bonus(2)).toBeLessThan(bonus(3));
  });

  it("a marked enemy's skeleton goes by the archer's stars, not the enemy's", () => {
    const r = battle(
      [
        setup('wraith_archer', 3, 6, noMana),
        setup('barrow_wight', 0, 7, far),
        setup('gravedigger', 7, 7, far),
      ],
      [setup('t_striker', 3, 3, still)],
    );
    const foe = uidOf(r, 't_striker', 'enemy');
    const rose = eventsOf(r, 'risen').find((e) => e.from === foe);
    expect(rose).toBeDefined();
    expect(healthOf(r, rose!.uid)).toBeCloseTo(base('risen_archer') * (1 + bonus(3) / 100), 0);
  });
});

describe('Grave Robber', () => {
  it("Dig's text names the same limit Grave Robber keeps", () => {
    const limits = ['gravedigger', 'bone_collector', 'ossuary_keeper'].map((id) => {
      const u = ctx.content.db.units[id]!;
      const dig = JSON.stringify(ctx.content.db.abilities[u.ability]!.steps);
      return [u.passive!.graveRobber!.maxMinions, Number(/"max":(\d+)/.exec(dig)?.[1] ?? 1)];
    });
    expect(limits).toEqual([
      [1, 1],
      [2, 2],
      [4, 4],
    ]);
  });

  it('a death near the Gravedigger raises his minion, never more than his cap', () => {
    const r = battle(
      [
        setup('gravedigger', 3, 5, noMana),
        setup('t_frail', 3, 4),
        setup('t_frail', 2, 4),
        setup('t_frail', 4, 4),
      ],
      [setup('t_striker', 3, 3), setup('t_striker', 2, 3), setup('t_striker', 4, 3)],
    );
    const me = uidOf(r, 'gravedigger');
    const minions = eventsOf(r, 'risen').filter((e) => e.from === me);
    expect(minions.length).toBeGreaterThan(0);
    for (const m of minions) expect(defOf(r, m.uid)).toBe('risen_minion');
    // Never more than 1 of his minions alive at once (1★).
    const alive = new Set<number>();
    let most = 0;
    for (const e of r.events) {
      if (e.type === 'risen' && e.from === me) alive.add(e.uid);
      if (e.type === 'unitDied') alive.delete(e.uid);
      most = Math.max(most, alive.size);
    }
    expect(most).toBeLessThanOrEqual(1);
  });
});

describe('Dig at the limit (spec 0133)', () => {
  // Digs again and again beside a dummy that never dies and never hits.
  const fight = (id: string) =>
    battle(
      [setup(id, 3, 5, { bonus: { flat: { startingMana: 80, maxMana: -40, moveSpeed: -100 } } })],
      [setup('t_dummy', 3, 4, still)],
    );

  it.each([
    ['gravedigger', 1],
    ['bone_collector', 2],
    ['ossuary_keeper', 4],
  ])('%s bursts an old minion for a fresh one and never passes %i', (id, cap) => {
    const r = fight(id);
    const me = uidOf(r, id);
    const bursts = eventsOf(r, 'boneBurst');
    expect(bursts.length).toBeGreaterThan(0);
    const alive = new Set<number>();
    let most = 0;
    for (const e of r.events) {
      if (e.type === 'risen' && e.from === me) alive.add(e.uid);
      if (e.type === 'unitDied') alive.delete(e.uid);
      most = Math.max(most, alive.size);
    }
    expect(most).toBe(cap);
    for (const b of bursts) {
      expect(defOf(r, b.uid)).toBe('risen_minion');
      expect(eventsOf(r, 'unitDied').some((e) => e.uid === b.uid && e.tick === b.tick)).toBe(true);
      expect(eventsOf(r, 'risen').some((e) => e.from === me && e.tick === b.tick)).toBe(true);
      // Never one this same Dig raised.
      expect(eventsOf(r, 'risen').find((e) => e.uid === b.uid)!.tick).toBeLessThan(b.tick);
    }
  });

  it('the burst hurts an enemy next to the minion, credited to the Gravedigger', () => {
    const r = fight('gravedigger');
    const me = uidOf(r, 'gravedigger');
    const ticks = new Set(eventsOf(r, 'boneBurst').map((e) => e.tick));
    expect(
      eventsOf(r, 'damage').some((e) => e.source === me && e.cause === 'ability' && ticks.has(e.tick)),
    ).toBe(true);
  });
});

describe('Grave Mark', () => {
  it('Volley of Bones shoots three enemies with his normal attack, marks and poisons them, more with each star', () => {
    for (const [id, stacks] of [
      ['bone_archer', 1],
      ['deadeye', 2],
      ['wraith_archer', 3],
    ] as const) {
      const r = battle(
        [setup(id, 3, 7, { bonus: { flat: { startingMana: 70, moveSpeed: -100 } } })],
        [1, 2, 4, 5].map((x) => setup('t_dummy', x, 0, still)),
      );
      const me = uidOf(r, id);
      const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === me)!.tick;
      const soon = (e: { tick: number }) => e.tick >= cast && e.tick <= cast + 15;
      const marked = eventsOf(r, 'statusApplied').filter(
        (e) => soon(e) && e.source === me && e.status === 'grave_mark',
      );
      expect(new Set(marked.map((e) => e.uid)).size, id).toBe(3);
      const attacks = eventsOf(r, 'damage').filter((e) => soon(e) && e.source === me && e.cause === 'attack');
      expect(new Set(attacks.map((e) => e.target)).size, id).toBe(3);
      const [, , poison] = ctx.content.db.abilities[ctx.content.db.units[id]!.ability]!.steps[0]!.effects;
      expect(poison).toMatchObject({ type: 'ailment', element: 'poison', stacks });
    }
  });

  it('only the skeleton archers of a Wraith Archer poison what they hit', () => {
    const run = (id: string) => {
      const r = battle(
        [setup(id, 3, 6, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } })],
        [
          setup('t_frail', 3, 3, { bonus: { flat: { moveSpeed: -100, maxHp: 1000 } } }),
          setup('t_dummy', 3, 1, { bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } }),
        ],
      );
      const bones = eventsOf(r, 'unitSpawned')
        .filter((s) => s.def === 'risen_archer')
        .map((s) => s.uid);
      expect(bones.length).toBeGreaterThan(0);
      return eventsOf(r, 'damage').some((e) => bones.includes(e.source ?? -1) && e.damageType === 'magic');
    };
    expect(run('wraith_archer')).toBe(true);
    expect(run('deadeye')).toBe(false);
  });

  // One volley at the start hits all three; with extra health they survive it, and allies finish them off.
  const volley = (extraHp: number) => {
    const r = battle(
      [
        setup('bone_archer', 3, 6, { bonus: { flat: { startingMana: 70, moveSpeed: -100 } } }),
        ...(extraHp > 0 ? [2, 3, 4] : []).map((x) => setup('t_striker', x, 4, still)),
      ],
      [2, 3, 4].map((x) => setup('t_frail', x, 3, { bonus: { flat: { moveSpeed: -100, maxHp: extraHp } } })),
    );
    const foes = new Set(
      eventsOf(r, 'unitSpawned')
        .filter((e) => e.def === 't_frail')
        .map((e) => e.uid),
    );
    expect(eventsOf(r, 'unitDied').filter((e) => foes.has(e.uid))).toHaveLength(3);
    return eventsOf(r, 'risen').filter((e) => foes.has(e.from)).length;
  };

  it('of three marked enemies that die, only one rises at 1★', () => {
    expect(volley(150)).toBe(1);
  });

  it('an enemy killed by the volley itself rises too, still only one at 1★', () => {
    expect(volley(0)).toBe(1);
  });

  it('a marked enemy that dies rises as an archer on his side', () => {
    const r = battle([setup('bone_archer', 3, 6, noMana)], [setup('t_striker', 3, 3, still)]);
    const foe = uidOf(r, 't_striker', 'enemy');
    const rose = eventsOf(r, 'risen').find((e) => e.from === foe);
    expect(rose).toBeDefined();
    const spawned = eventsOf(r, 'unitSpawned').find((e) => e.uid === rose!.uid)!;
    expect([spawned.def, spawned.team]).toEqual(['risen_archer', 'player']);
  });
});

describe('Decay', () => {
  it('both faction tiers say how fast their skeletons crumble', () => {
    for (const t of ctx.content.db.traits.barrow!.thresholds)
      for (const id of [t.rise!.guard, t.rise!.archer])
        expect(t.description).toContain(
          `lose [dmg:${ctx.content.db.units[id]!.passive!.stats!.flat!.decayPct}% of their max HP] every second`,
        );
  });

  it('a risen skeleton crumbles: 5% of its max health a second, with nobody hitting it', () => {
    const r = battle([setup('risen_guard', 0, 7, still)], [setup('t_dummy', 7, 0, still)]);
    const me = uidOf(r, 'risen_guard');
    const max = eventsOf(r, 'unitSpawned').find((e) => e.uid === me)!.maxHp;
    const ticks = eventsOf(r, 'damage').filter(
      (e) =>
        e.target === me && e.source === null && e.tick > 0 && e.tick <= 2 * ctx.config.battle.ticksPerSecond,
    );
    const lost = ticks.reduce((n, e) => n + e.amount, 0);
    expect(lost).toBeCloseTo(max * 0.05 * 2, -1);
  });
});
