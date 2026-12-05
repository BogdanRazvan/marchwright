import { describe, expect, it } from 'vitest';
import { battle, eventsOf, setup } from './helpers';

/** Spec 0059 step 4: a siege carries each unit's health from wave to wave (`hpPct` in, `hpEnd` out). */
describe('carried health (AC-3.2)', () => {
  it('a unit starts at hpPct of its most, and the spawn event says so', () => {
    const r = battle([setup('t_dummy', 3, 6, { hpPct: 40 })], [setup('t_frail', 3, 1)]);
    const spawn = eventsOf(r, 'unitSpawned').find((e) => e.team === 'player');
    expect(spawn?.hp).toBe(Math.round((spawn?.maxHp ?? 0) * 0.4));
    const full = battle([setup('t_dummy', 3, 6)], [setup('t_frail', 3, 1)]);
    expect(eventsOf(full, 'unitSpawned').find((e) => e.team === 'player')?.hp).toBeUndefined();
  });

  it('never starts a unit below 1 health', () => {
    const r = battle([setup('t_dummy', 3, 6, { hpPct: 0 })], [setup('t_frail', 3, 1)]);
    expect(eventsOf(r, 'unitSpawned').find((e) => e.team === 'player')?.hp).toBe(1);
  });

  it('hpEnd is the health left in %, 0 for the fallen, with the setup index of each starting unit', () => {
    const r = battle(
      [setup('t_striker', 3, 6), setup('t_dummy', 4, 6, { hpPct: 50 })],
      [setup('t_frail', 3, 1)],
    );
    expect(r.winner).toBe('player');
    const players = r.stats.filter((s) => s.team === 'player');
    expect(players.map((s) => s.setup)).toEqual([0, 1]);
    expect(players.find((s) => s.setup === 1)?.hpEnd).toBe(50);
    const enemy = r.stats.find((s) => s.team === 'enemy');
    expect(enemy?.survived).toBe(false);
    expect(enemy?.hpEnd).toBe(0);
  });

  it('a living unit ends with at least 1% health, even at a sliver (review)', () => {
    // A dummy that starts at 1 health of thousands, untouched: its share rounds to 0 without the floor.
    const r = battle([setup('t_dummy', 3, 6, { hpPct: 0 })], [setup('t_frail', 0, 0)]);
    const me = r.stats.find((s) => s.team === 'player');
    if (me?.survived) expect(me.hpEnd).toBeGreaterThanOrEqual(1);
    for (const s of r.stats) if (s.survived) expect(s.hpEnd).toBeGreaterThanOrEqual(1);
  });
});
