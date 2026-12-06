import { describe, expect, it } from 'vitest';
import { battleMeter } from '../src/core';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** Spec 0015: the damage report adds up the battle's events per unit. */
const db = ctx.content.db;
const tough = { bonus: { pct: { maxHp: 2000 } } };

describe('damage report', () => {
  it('splits attack damage from ability damage, and counts damage taken', () => {
    const r = battle(
      [setup('t_striker', 3, 5, tough), setup('t_zapper', 3, 6, tough)],
      [setup('t_striker', 3, 4, tough)],
    );
    const rows = battleMeter(r.events, 'player', db);
    const striker = rows.find((x) => x.uid === uidOf(r, 't_striker'));
    const zapper = rows.find((x) => x.uid === uidOf(r, 't_zapper'));
    const dealt = (uid: number, cause: string): number =>
      eventsOf(r, 'damage')
        .filter((d) => d.source === uid && d.cause === cause)
        .reduce((n, d) => n + d.amount + d.absorbed, 0);
    expect(striker?.attack).toBe(dealt(uidOf(r, 't_striker'), 'attack'));
    expect(striker?.attack).toBeGreaterThan(0);
    expect(zapper?.ability).toBe(dealt(uidOf(r, 't_zapper'), 'ability'));
    expect(zapper?.ability).toBeGreaterThan(0);
    const taken = eventsOf(r, 'damage')
      .filter((d) => d.target === uidOf(r, 't_striker'))
      .reduce((n, d) => n + d.amount + d.absorbed, 0);
    expect(striker?.taken).toBe(taken);
    // Only your side, sorted by damage dealt.
    expect(rows).toHaveLength(2);
    expect((rows[0]?.attack ?? 0) + (rows[0]?.ability ?? 0)).toBeGreaterThanOrEqual(
      (rows[1]?.attack ?? 0) + (rows[1]?.ability ?? 0),
    );
  });

  it('counts healing done, and only the events up to a tick', () => {
    const r = battle([setup('monk', 3, 6), setup('t_dummy', 3, 5)], [setup('t_striker', 3, 4, tough)]);
    const monk = (tick?: number) => battleMeter(r.events, 'player', db, tick).find((x) => x.def === 'monk');
    const healed = eventsOf(r, 'heal')
      .filter((h) => h.source === uidOf(r, 'monk'))
      .reduce((n, h) => n + h.amount, 0);
    expect(monk()?.healed).toBe(healed);
    expect(healed).toBeGreaterThan(0);
    const half = Math.floor(r.ticks / 2);
    expect(monk(half)?.healed ?? 0).toBeLessThanOrEqual(healed);
    expect(battleMeter(r.events, 'player', db, -1)).toHaveLength(0);
  });

  it('gives summons their own rows, marked', () => {
    const r = battle(
      [setup('jonin', 3, 7, { bonus: { flat: { startingMana: 1000 }, pct: { maxHp: 2000 } } })],
      [setup('t_dummy', 3, 2)],
    );
    const rows = battleMeter(r.events, 'player', db);
    expect(rows.filter((x) => x.summoned).map((x) => x.def)).toEqual([
      'jonin_genin',
      'jonin_genin',
      'jonin_genin',
      'jonin_genin',
    ]);
    expect(rows.find((x) => x.def === 'jonin')?.summoned).toBe(false);
  });

  it('splits dealt damage by type, attack plus ability, for either team (spec 0073)', () => {
    const r = battle(
      [setup('t_striker', 3, 5, tough), setup('t_zapper', 3, 6, tough)],
      [setup('t_striker', 3, 4, tough)],
    );
    for (const team of ['player', 'enemy'] as const) {
      const rows = battleMeter(r.events, team, db);
      for (const row of rows) {
        const typed = eventsOf(r, 'damage')
          .filter((d) => d.source === row.uid && d.cause !== 'overtime')
          .reduce((m, d) => ({ ...m, [d.damageType]: m[d.damageType] + d.amount + d.absorbed }), {
            physical: 0,
            magic: 0,
            true: 0,
          });
        expect(row.byType).toEqual(typed);
        expect(row.byType.physical + row.byType.magic + row.byType.true).toBe(row.attack + row.ability);
      }
    }
    const zapper = battleMeter(r.events, 'player', db).find((x) => x.def === 't_zapper');
    expect(zapper?.byType.magic).toBeGreaterThan(0);
    expect(battleMeter(r.events, 'enemy', db)).toHaveLength(1);
  });
});
