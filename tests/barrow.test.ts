import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';
import type { BattleResult } from '../src/core/battle/types';

/** The Barrow Host (spec 0050): Unrest, Drain, Grave Robber and Grave Mark. */
const noMana = { bonus: { flat: { maxMana: 100000 } } };
const still = { bonus: { flat: { moveSpeed: -100 } } };
const defOf = (r: BattleResult, uid: number): string | undefined =>
  eventsOf(r, 'unitSpawned').find((e) => e.uid === uid)?.def;

describe('the faction', () => {
  it('is a deep trait at 3 and 7 that raises 1, then 3', () => {
    const t = ctx.content.db.traits.barrow!;
    expect(t.thresholds.map((x) => [x.count, x.match ?? 'atLeast', x.rise?.count])).toEqual([
      [3, 'atLeast', 1],
      [7, 'atLeast', 3],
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

describe('Drain', () => {
  it('heals the Wight from his blows', () => {
    const r = battle([setup('barrow_wight', 3, 4, noMana)], [setup('t_striker', 3, 3, still)]);
    const me = uidOf(r, 'barrow_wight');
    expect(eventsOf(r, 'heal').some((e) => e.source === me && e.target === me)).toBe(true);
  });
});

describe('Grave Robber', () => {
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

describe('Grave Mark', () => {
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
