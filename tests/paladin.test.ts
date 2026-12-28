import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Templar paladin line (spec 0046): Oathsworn, Paladin, Holy Champion, and Martyr's Oath. */
const units = ctx.content.db.units;
const tps = ctx.config.battle.ticksPerSecond;
const noMana = { bonus: { flat: { maxMana: 100000 } } };
const deadly = { bonus: { flat: { attackDamage: 100000 } } };

describe('paladin line roster', () => {
  it('is one legendary Vanguard line of the Templars, sharing 20%, 30% and 40%', () => {
    expect(units.oathsworn?.evolvesInto).toEqual(['paladin']);
    expect(units.paladin?.evolvesInto).toEqual(['holy_champion']);
    expect(units.holy_champion?.evolvesInto).toEqual([]);
    for (const [id, share] of [
      ['oathsworn', 0.2],
      ['paladin', 0.3],
      ['holy_champion', 0.4],
    ] as const) {
      const u = units[id];
      expect([u?.faction, u?.class, u?.unlocked], id).toEqual(['templars', 'vanguard', true]);
      expect(u?.passive?.oath?.share, id).toBe(share);
    }
  });
});

describe("Martyr's Oath", () => {
  // The same blow with the Oathsworn beside the ally, and far from it.
  const near = battle([setup('t_dummy', 3, 4), setup('oathsworn', 3, 5, noMana)], [setup('t_striker', 3, 3)]);
  const far = battle([setup('t_dummy', 3, 4), setup('oathsworn', 0, 7, noMana)], [setup('t_striker', 3, 3)]);
  const firstOn = (r: typeof near) => {
    const ally = uidOf(r, 't_dummy');
    return eventsOf(r, 'damage').find((e) => e.target === ally)!;
  };

  it("takes a share of a blow on an ally beside him, before the ally's armor", () => {
    const full = firstOn(far).amount;
    const hit = firstOn(near);
    // 20% shared: the dummy (no armor) takes 80% of the blow.
    expect(Math.abs(hit.amount - full * 0.8)).toBeLessThanOrEqual(1.5);
    const shared = eventsOf(near, 'damage').find((e) => e.cause === 'shared')!;
    expect([shared.target, shared.tick]).toEqual([uidOf(near, 'oathsworn'), hit.tick]);
    expect(shared.amount).toBeGreaterThan(0);
    expect(shared.amount).toBeLessThan(full * 0.2); // his armor cuts his part
  });

  it('shares nothing for an ally out of reach', () => {
    const hit = firstOn(far);
    expect(eventsOf(far, 'damage').some((e) => e.cause === 'shared' && e.tick === hit.tick)).toBe(false);
  });
});

describe('last stand', () => {
  it('a killing blow leaves him at 1 health, untouchable for 2s, once', () => {
    const r = battle([setup('oathsworn', 3, 4, noMana)], [setup('t_striker', 3, 3, deadly)]);
    const pal = uidOf(r, 'oathsworn');
    const stands = eventsOf(r, 'statusApplied').filter((e) => e.uid === pal && e.status === 'untouchable');
    expect(stands).toHaveLength(1);
    const start = stands[0]!.tick;
    expect(stands[0]!.untilTick).toBe(start + 2 * tps);
    const hit = eventsOf(r, 'damage').find((e) => e.target === pal && e.tick === start)!;
    expect(hit.hp).toBe(1);
    expect(
      eventsOf(r, 'damage').some((e) => e.target === pal && e.tick > start && e.tick < start + 2 * tps),
    ).toBe(false);
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === pal);
    expect(died?.tick ?? Infinity).toBeGreaterThanOrEqual(start + 2 * tps);
  });

  it('when it ends, heals the allies beside him by a share of what he took for them', () => {
    const r = battle(
      [setup('t_dummy', 3, 4), setup('oathsworn', 3, 5, noMana)],
      [
        setup('t_striker', 3, 3, { bonus: { flat: { attackDamage: 600 } } }),
        // Deadly to him through his share, while the dummy lives to be healed.
        setup('t_archer', 3, 0, { bonus: { flat: { attackDamage: 5000 } } }),
      ],
    );
    const ally = uidOf(r, 't_dummy');
    const pal = uidOf(r, 'oathsworn');
    const end = eventsOf(r, 'statusEnded').find((e) => e.uid === pal && e.status === 'untouchable');
    expect(end).toBeDefined();
    expect(eventsOf(r, 'heal').some((e) => e.tick === end!.tick && e.target === ally)).toBe(true);
  });

  it('comes before a Valkyrie’s catch', () => {
    const r = battle(
      [setup('oathsworn', 3, 4, noMana), setup('shieldmaiden', 0, 7, noMana)],
      [setup('t_striker', 3, 3, deadly)],
    );
    const pal = uidOf(r, 'oathsworn');
    const stand = eventsOf(r, 'statusApplied').find((e) => e.uid === pal && e.status === 'untouchable')!;
    expect(eventsOf(r, 'caught').some((e) => e.uid === pal && e.tick === stand.tick)).toBe(false);
  });
});

describe('Judgement', () => {
  it('hits harder after he has taken blows for his allies', () => {
    const lone = battle([setup('oathsworn', 3, 4)], [setup('t_dummy', 3, 3)]);
    const palA = uidOf(lone, 'oathsworn');
    const base = eventsOf(lone, 'damage').find((e) => e.source === palA && e.cause === 'ability')!;
    const guarded = battle(
      [setup('t_dummy', 3, 4), setup('oathsworn', 3, 5)],
      [setup('t_striker', 3, 3, { bonus: { flat: { attackDamage: 200 } } })],
    );
    const palB = uidOf(guarded, 'oathsworn');
    const grown = eventsOf(guarded, 'damage').find((e) => e.source === palB && e.cause === 'ability');
    expect(grown).toBeDefined();
    // Raw before resist: the dummy has no magic resist, the striker has none either.
    expect(grown!.amount + grown!.absorbed).toBeGreaterThan(base.amount + base.absorbed);
  });
});

const still = { bonus: { flat: { moveSpeed: -100 } } };

describe('what each star adds to Judgement (spec 0166)', () => {
  it('the Paladin heals the most hurt ally for part of what he dealt', () => {
    const run = (unit: string) => {
      const r = battle(
        [setup(unit, 3, 4), setup('t_dummy', 6, 4)],
        [setup('t_dummy', 3, 3), setup('t_striker', 6, 3, { bonus: { flat: { attackDamage: 300 } } })],
      );
      const me = uidOf(r, unit);
      const ticks = eventsOf(r, 'abilityCast')
        .filter((e) => e.uid === me)
        .map((e) => e.tick);
      return eventsOf(r, 'heal').filter((e) => e.source === me && ticks.includes(e.tick));
    };
    expect(run('paladin').length).toBeGreaterThan(0);
    expect(run('oathsworn')).toEqual([]);
  });

  it('back from being untouchable, the Holy Champion strikes every enemy next to him', () => {
    const run = (unit: string) => {
      const r = battle(
        [setup(unit, 3, 4, noMana)],
        [setup('t_striker', 3, 3, deadly), setup('t_dummy', 4, 3, still), setup('t_dummy', 6, 0, still)],
      );
      const me = uidOf(r, unit);
      const end = eventsOf(r, 'statusEnded').find((e) => e.uid === me && e.status === 'untouchable')!;
      return eventsOf(r, 'damage').filter(
        (e) => e.source === me && e.tick === end.tick && e.damageType === 'magic',
      ).length;
    };
    expect(run('holy_champion')).toBe(2);
    expect(run('paladin')).toBe(0);
  });
});
