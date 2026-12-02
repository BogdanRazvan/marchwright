import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Northmen Fimbul line (spec 0049): Ice Priest, Winter Lord, Fimbul King. */
const units = ctx.content.db.units;
const tps = ctx.config.battle.ticksPerSecond;
const mana = { bonus: { flat: { startingMana: 1000 } } };
const still = { bonus: { flat: { moveSpeed: -100 } } };

describe('fimbul line roster', () => {
  it('is a legendary Mystic line of the Northmen; only the Fimbul King shatters', () => {
    expect(units.ice_priest?.evolvesInto).toEqual(['winter_lord']);
    expect(units.winter_lord?.evolvesInto).toEqual(['fimbul_king']);
    expect(units.fimbul_king?.evolvesInto).toEqual([]);
    expect(
      ['ice_priest', 'winter_lord', 'fimbul_king'].map((id) => units[id]?.passive?.shatterBelowPct),
    ).toEqual([undefined, undefined, 15]);
  });
});

describe('Fimbulwinter', () => {
  it('chills the enemy rows one at a time, front to back, then wraps', () => {
    // Out of range (range 3) so only the winter touches them; the front row is y 2, the back row y 0.
    const r = battle(
      [setup('ice_priest', 0, 7, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } })],
      [setup('t_dummy', 6, 2, still), setup('t_dummy', 7, 0, still)],
    );
    const front = eventsOf(r, 'unitSpawned').find((e) => e.cell.y === 2 && e.team === 'enemy')!.uid;
    const back = eventsOf(r, 'unitSpawned').find((e) => e.cell.y === 0 && e.team === 'enemy')!.uid;
    const pulses = eventsOf(r, 'statusApplied').filter((e) => e.status === 'winter');
    expect(pulses.slice(0, 3).map((e) => [e.uid, e.tick])).toEqual([
      [front, 3 * tps],
      [back, 6 * tps],
      [front, 9 * tps],
    ]);
  });
});

describe('Blizzard', () => {
  it('falls on the tightest knot of enemies and chills them', () => {
    const r = battle(
      [setup('ice_priest', 3, 5, mana)],
      [
        setup('t_dummy', 2, 2, still),
        setup('t_dummy', 3, 2, still),
        setup('t_dummy', 4, 2, still),
        setup('t_dummy', 7, 0, still),
      ],
    );
    const me = uidOf(r, 'ice_priest');
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === me)!;
    const hit = eventsOf(r, 'statusApplied').filter((e) => e.status === 'winter' && e.tick === cast.tick);
    const lone = eventsOf(r, 'unitSpawned').find((e) => e.cell.x === 7)!.uid;
    expect(hit).toHaveLength(3);
    expect(hit.some((e) => e.uid === lone)).toBe(false);
  });
});

describe('Shatter', () => {
  // The king stays out of reach (still, range 3); an ally striker chips the chilled enemy down.
  const run = (king: string) =>
    battle(
      [
        setup(king, 0, 7, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } }),
        setup('t_striker', 3, 4),
      ],
      [setup('t_striker', 3, 3, still)],
    );

  it('a chilled enemy the Fimbul King leaves under 15% dies at once', () => {
    const r = run('fimbul_king');
    const foe = uidOf(r, 't_striker', 'enemy');
    const s = eventsOf(r, 'shattered').find((e) => e.uid === foe);
    expect(s).toBeDefined();
    const blow = eventsOf(r, 'damage')
      .filter((e) => e.target === foe && e.tick === s!.tick)
      .pop()!;
    expect(blow.hp).toBeGreaterThan(0);
    expect(eventsOf(r, 'unitDied').find((e) => e.uid === foe)?.tick).toBe(s!.tick);
  });

  it('the Winter Lord never shatters', () => {
    expect(eventsOf(run('winter_lord'), 'shattered')).toEqual([]);
  });
});
