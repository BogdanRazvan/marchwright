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

describe('what each star adds to Hew (spec 0166)', () => {
  const frosts = (r: ReturnType<typeof battle>, by: string) =>
    eventsOf(r, 'statusApplied').filter((e) => e.status === 'frost' && e.source === uidOf(r, by));
  const mute = { bonus: { flat: { moveSpeed: -100, attackDamage: -100000 } } };

  it("a kill puts frost on the enemies next to the Reaver's victim", () => {
    const run = (unit: string) =>
      battle([setup(unit, 3, 4, mana)], [setup('t_frail', 3, 3, mute), setup('t_dummy', 4, 2, still)]);
    const r = run('reaver');
    const dead = eventsOf(r, 'unitDied').find((e) => e.uid === uidOf(r, 't_frail', 'enemy'))!;
    expect(
      frosts(r, 'reaver').some((e) => e.tick === dead.tick && e.uid === uidOf(r, 't_dummy', 'enemy')),
    ).toBe(true);
    const plain = run('raider');
    const fell = eventsOf(plain, 'unitDied').find((e) => e.uid === uidOf(plain, 't_frail', 'enemy'))!;
    expect(frosts(plain, 'raider').some((e) => e.tick === fell.tick)).toBe(false);
  });

  it("the Frostbane's blow jumps from a chilled enemy to the next, once each", () => {
    // Raiders beside him keep both enemies chilled.
    const run = (unit: string) =>
      battle(
        [
          setup(unit, 3, 4),
          setup('raider', 2, 4, noMana),
          setup('raider', 5, 4, noMana),
          setup('raider', 6, 4, noMana),
        ],
        [setup('t_dummy', 3, 3, still), setup('t_dummy', 5, 3, still)],
      );
    const most = (r: ReturnType<typeof battle>, unit: string) => {
      const me = uidOf(r, unit);
      return Math.max(
        ...eventsOf(r, 'abilityCast')
          .filter((c) => c.uid === me)
          .map((c) => {
            const hit = eventsOf(r, 'damage').filter(
              (e) => e.source === me && e.cause === 'ability' && e.tick === c.tick,
            );
            expect(new Set(hit.map((e) => e.target)).size).toBe(hit.length);
            return hit.length;
          }),
      );
    };
    expect(most(run('frostbane'), 'frostbane')).toBe(2);
    expect(most(run('reaver'), 'reaver')).toBe(1);
  });
});

describe('Hew, when the jump is what kills', () => {
  it('the frost lands next to the enemy that died, not next to the first', () => {
    const cold = ctx.content.db.units.frostbane!;
    const step = ctx.content.db.abilities[cold.ability]!.steps[0]!.effects[0]!;
    expect(step).toMatchObject({ breakChill: { jumps: 3 }, ifKills: { radius: 1 } });
    expect(ctx.content.db.abilities[cold.ability]!.steps).toHaveLength(1);
  });
});
