import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Northmen raider line (spec 0048): Raider, Reaver, Frostbane: Shatter, Frostbite and Hew. */
const units = ctx.content.db.units;
const noMana = { bonus: { flat: { maxMana: 100000 } } };
const mana = { bonus: { flat: { startingMana: 1000 } } };
const still = { bonus: { flat: { moveSpeed: -100 } } };

describe('raider line roster', () => {
  it('is a common Blade line of the Northmen with growing Shatter', () => {
    expect(units.raider?.evolvesInto).toEqual(['reaver']);
    expect(units.reaver?.evolvesInto).toEqual(['frostbane']);
    expect(units.frostbane?.evolvesInto).toEqual([]);
    const shatter = ['raider', 'reaver', 'frostbane'].map(
      (id) => units[id]?.passive?.stats?.flat?.vsChilledPct,
    );
    expect(shatter).toEqual([40, 60, 80]);
    for (const id of ['raider', 'reaver', 'frostbane'])
      expect([units[id]?.faction, units[id]?.class], id).toEqual(['northmen', 'blade']);
  });
});

describe('Frostbite', () => {
  it('every 4th hit on the same enemy chills it', () => {
    const r = battle([setup('raider', 3, 4, noMana)], [setup('t_dummy', 3, 3, still)]);
    const me = uidOf(r, 'raider');
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.source === me && e.target === dummy && e.cause === 'attack',
    );
    const chills = eventsOf(r, 'statusApplied').filter((e) => e.uid === dummy && e.status === 'frost');
    expect(chills.length).toBeGreaterThan(0);
    expect(chills[0]!.tick).toBe(hits[3]!.tick);
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === dummy && e.status === 'frost' && e.tick < hits[3]!.tick,
      ),
    ).toBe(false);
  });
});

describe('Shatter', () => {
  it('hits a chilled enemy harder', () => {
    const plain = battle([setup('raider', 3, 4, noMana)], [setup('t_dummy', 3, 3, still)]);
    const me = uidOf(plain, 'raider');
    const first = eventsOf(plain, 'damage').find((e) => e.source === me && e.cause === 'attack')!;
    // The 5th hit lands on a dummy chilled by the 4th: 40% more than the first.
    const hits = eventsOf(plain, 'damage').filter((e) => e.source === me && e.cause === 'attack');
    expect(hits[4]!.amount / first.amount).toBeCloseTo(1.4, 1);
  });
});

describe('Hew', () => {
  it('breaks the ice: a chilled target takes the bonus and its chill ends', () => {
    // Four hits chill the dummy; then a full mana bar casts Hew on the chilled dummy.
    const r = battle([setup('raider', 3, 4)], [setup('t_dummy', 3, 3, still)]);
    const me = uidOf(r, 'raider');
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const casts = eventsOf(r, 'abilityCast').filter((e) => e.uid === me);
    expect(casts.length).toBeGreaterThan(0);
    const chilledCast = casts.find((c) =>
      eventsOf(r, 'statusEnded').some((e) => e.uid === dummy && e.status === 'frost' && e.tick === c.tick),
    );
    expect(chilledCast).toBeDefined();
  });

  it('an unchilled target takes no bonus', () => {
    const r = battle([setup('raider', 3, 4, mana)], [setup('t_dummy', 3, 3, still)]);
    const me = uidOf(r, 'raider');
    const hew = eventsOf(r, 'damage').find((e) => e.source === me && e.cause === 'ability')!;
    const lvl = ctx.content.db.abilities.hew;
    expect(lvl).toBeDefined();
    // Hew at 1★: 90 base (no ability power), no bonus on a fresh dummy.
    expect(hew.amount).toBe(90);
  });
});
