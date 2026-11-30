import { describe, expect, it } from 'vitest';
import { battleMeter } from '../src/core/battle/meter';
import { battle, ctxWithBattle, eventsOf, exactCtx, setup, uidOf } from './helpers';

/** Spec 0034: damage ranges, critical hits, and the dice they leave alone. */
describe('battle variance', () => {
  const live = ctxWithBattle({}, {});
  const striker = (): ReturnType<typeof setup> => setup('t_striker', 3, 4);
  const dummy = (): ReturnType<typeof setup> => setup('t_dummy', 3, 3);
  const attackHits = (r: ReturnType<typeof battle>, uid: number) =>
    eventsOf(r, 'damage').filter((e) => e.source === uid && e.cause === 'attack');
  // The striker's exact hit and the zapper's exact ability hit, with the dice off.
  const exact = battle([striker(), setup('t_zapper', 4, 4)], [dummy()], 1, exactCtx());
  const hit = attackHits(exact, uidOf(exact, 't_striker'))[0]?.amount ?? 0;
  const zap =
    eventsOf(exact, 'damage').find((e) => e.source === uidOf(exact, 't_zapper') && e.cause === 'ability')
      ?.amount ?? 0;

  it('the same seed gives the same battle, another seed can differ (AC-1, AC-2)', () => {
    const a = battle([striker()], [dummy()], 7, live);
    const b = battle([striker()], [dummy()], 7, live);
    expect(b.events).toEqual(a.events);
    const amounts = (seed: number) =>
      eventsOf(battle([striker()], [dummy()], seed, live), 'damage').map((e) => e.amount);
    expect(amounts(1)).not.toEqual(amounts(2));
  });

  it('attack hits land within 10% either way of their value (AC-3)', () => {
    const c = ctxWithBattle({}, { critChance: 0 });
    const r = battle([striker()], [dummy()], 3, c);
    const hits = attackHits(r, uidOf(r, 't_striker')).map((e) => e.amount + e.absorbed);
    expect(hits.length).toBeGreaterThan(20);
    for (const h of hits) {
      expect(h).toBeGreaterThanOrEqual(Math.floor(hit * 0.9));
      expect(h).toBeLessThanOrEqual(Math.ceil(hit * 1.1));
    }
    expect(new Set(hits).size).toBeGreaterThan(3);
  });

  it('every attack and ability hit crits for 1.5x at crit chance 1, flagged (AC-4, AC-6)', () => {
    const c = ctxWithBattle({ damageSpread: 0 }, { critChance: 1 });
    const r = battle([striker(), setup('t_zapper', 4, 4)], [dummy()], 1, c);
    const s = attackHits(r, uidOf(r, 't_striker'));
    expect(s.length).toBeGreaterThan(5);
    for (const e of s) {
      expect(Math.abs(e.amount - hit * 1.5)).toBeLessThanOrEqual(1);
      expect(e.crit).toBe(true);
    }
    const zaps = eventsOf(r, 'damage').filter(
      (e) => e.source === uidOf(r, 't_zapper') && e.cause === 'ability',
    );
    expect(zaps.length).toBeGreaterThan(0);
    for (const e of zaps) {
      expect(Math.abs(e.amount - zap * 1.5)).toBeLessThanOrEqual(1);
      expect(e.crit).toBe(true);
    }
  });

  it('with the dice off, hits are exact and never crit (AC-5)', () => {
    const r = battle([striker()], [dummy()], 3, exactCtx());
    const hits = attackHits(r, uidOf(r, 't_striker'));
    expect(hits.length).toBeGreaterThan(5);
    expect(hit).toBeGreaterThan(0);
    for (const e of hits) {
      expect(e.amount).toBe(hit);
      expect(e.crit).toBeUndefined();
    }
  });

  it('statue hits stay exact and never crit (AC-3, AC-4)', () => {
    const c = ctxWithBattle({}, { critChance: 1 });
    const statue = setup('t_dummy', 3, 3, { bonus: { flat: { hitsToBreak: 4 } } });
    const r = battle([striker()], [statue], 1, c);
    const hits = attackHits(r, uidOf(r, 't_striker'));
    expect(hits).toHaveLength(4);
    for (const e of hits) {
      expect(e.amount).toBe(25000);
      expect(e.crit).toBeUndefined();
    }
  });

  it('the damage report counts crits per unit (AC-7)', () => {
    const c = ctxWithBattle({ damageSpread: 0 }, { critChance: 1 });
    const r = battle([striker()], [dummy()], 1, c);
    const row = battleMeter(r.events, 'player', c.content.db).find((m) => m.def === 't_striker');
    expect(row?.crits).toBe(attackHits(r, uidOf(r, 't_striker')).length);
  });
});
