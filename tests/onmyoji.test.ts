import { describe, expect, it } from 'vitest';
import type { AbilityDef, ContentDb, UnitDef } from '../src/core/defs';
import { createGameCtx } from '../src/content';
import { fire, spreadingFire } from '../src/content/elements';
import { battle, ctx, eventsOf, setup, testDb, uidOf } from './helpers';

/** The Onmyōji line (spec 0029) and the engine piece it brought in: a dot that spreads on death. */
const units = ctx.content.db.units;
const mana = { bonus: { flat: { startingMana: 1000 } } };

describe('Onmyōji line roster', () => {
  it('is one unique line of three in the Eastern Dynasty, ending at 3 stars', () => {
    expect(units.ofuda_scribe?.evolvesInto).toEqual(['onmyoji']);
    expect(units.onmyoji?.evolvesInto).toEqual(['grand_onmyoji']);
    expect(units.grand_onmyoji?.evolvesInto).toEqual([]);
    for (const id of ['ofuda_scribe', 'onmyoji', 'grand_onmyoji']) {
      const u = units[id];
      expect(u?.faction, id).toBe('empire');
      expect(u?.rarity, id).toBe(3);
      expect(u?.stats.range, id).toBe(5);
      expect(u?.targeting, id).toBe('farthestInReach');
    }
    expect(units.ofuda_scribe?.stats.turnSpeed).toBe(480);
    expect(units.onmyoji?.stats.turnSpeed).toBe(624);
    expect(units.grand_onmyoji?.stats.turnSpeed).toBe(624);
    expect(units.ofuda_scribe?.styles).toEqual(['dps']);
    expect(units.onmyoji?.styles).toEqual(['dps', 'disabler']);
    expect(units.grand_onmyoji?.styles).toEqual(['dps', 'summoner']);
    expect(units.shikigami_fox?.pool).toBe('summon');
  });
});

describe('Ofuda Scribe', () => {
  it('bursts a talisman on every third attack', () => {
    const r = battle([setup('ofuda_scribe', 3, 0)], [setup('t_dummy', 3, 5)]);
    const me = uidOf(r, 'ofuda_scribe');
    const attacks = eventsOf(r, 'attack').filter((e) => e.uid === me);
    const magic = eventsOf(r, 'damage').filter(
      // Its attacks are magic too (a Mystic, spec 0054): the talisman is the trait-caused hit.
      (d) =>
        d.source === me &&
        d.damageType === 'magic' &&
        d.cause !== 'dot' &&
        d.cause !== 'ability' &&
        d.cause !== 'attack',
    );
    expect(attacks.length).toBeGreaterThanOrEqual(6);
    expect(magic.length).toBe(Math.floor(attacks.length / 3));
  });

  it('burns its target and the enemy nearest it with its cast', () => {
    const r = battle(
      [setup('ofuda_scribe', 3, 0, mana)],
      [setup('t_dummy', 3, 5), setup('t_dummy', 4, 5), setup('t_dummy', 0, 3)],
    );
    const cast = eventsOf(r, 'abilityCast')[0];
    expect(cast).toBeDefined();
    const burned = new Set(
      eventsOf(r, 'statusApplied')
        .filter((e) => e.status === 'fire' && e.tick === cast?.tick)
        .map((e) => e.uid),
    );
    expect(burned.size).toBe(2);
  });
});

describe('Onmyōji', () => {
  it('fox fire burns and stuns three different enemies', () => {
    const r = battle(
      [setup('onmyoji', 3, 0, mana)],
      [setup('t_dummy', 0, 6), setup('t_dummy', 2, 6), setup('t_dummy', 4, 6), setup('t_dummy', 6, 6)],
    );
    const cast = eventsOf(r, 'abilityCast')[0];
    const at = eventsOf(r, 'statusApplied').filter((e) => e.tick === cast?.tick);
    const burned = new Set(at.filter((e) => e.status === 'fire').map((e) => e.uid));
    const stunned = new Set(at.filter((e) => e.status === 'stun').map((e) => e.uid));
    expect(burned.size).toBe(3);
    expect(stunned).toEqual(burned);
  });

  it('its fire jumps to the next enemy when a burning one falls', () => {
    const r = battle([setup('onmyoji', 3, 0, mana)], [setup('t_frail', 3, 6), setup('t_dummy', 6, 6)], 1);
    const frail = uidOf(r, 't_frail', 'enemy');
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === frail);
    expect(died).toBeDefined();
    // Fox fire may already have lit the dummy; the jump re-lights it on the frail's death tick.
    const jump = eventsOf(r, 'statusApplied').find(
      (e) => e.status === 'fire' && e.uid === dummy && e.tick === died?.tick,
    );
    expect(jump).toBeDefined();
  });
});

describe('spreading dots', () => {
  const igniter = (id: string, effect: typeof fire): [UnitDef, AbilityDef] => [
    {
      ...(testDb.units.t_caster as UnitDef),
      id,
      ability: id,
      stats: { ...testDb.units.t_caster!.stats, range: 4 },
    },
    {
      id,
      name: id,
      description: 'Burns its target.',
      steps: [{ target: { kind: 'currentTarget' }, effects: [effect(5, 4)] }],
    },
  ];
  const [spreadU, spreadA] = igniter('t_spreader', spreadingFire);
  const [plainU, plainA] = igniter('t_igniter', fire);
  const db: ContentDb = {
    ...testDb,
    units: { ...testDb.units, t_spreader: spreadU, t_igniter: plainU },
    abilities: { ...testDb.abilities, t_spreader: spreadA, t_igniter: plainA },
  };
  const c = createGameCtx(db);
  const run = (def: string) => {
    const r = battle(
      [setup(def, 3, 0, { ...mana, bonus: { flat: { startingMana: 1000, attackDamage: -50 } } })],
      [setup('t_frail', 3, 4), setup('t_dummy', 6, 6)],
      1,
      c,
    );
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const frail = uidOf(r, 't_frail', 'enemy');
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === frail);
    expect(died).toBeDefined();
    return eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'fire' && e.uid === dummy && e.tick === died?.tick,
    );
  };

  it("a spreading burn jumps to the fallen unit's nearest ally", () => {
    expect(run('t_spreader')).toHaveLength(1);
  });

  it('a plain burn dies with its target', () => {
    expect(run('t_igniter')).toHaveLength(0);
  });
});

describe('Grand Onmyōji', () => {
  it('folds a paper fox at the start of battle', () => {
    const r = battle([setup('grand_onmyoji', 3, 0)], [setup('t_dummy', 3, 7)]);
    const fox = eventsOf(r, 'unitSpawned').filter((e) => e.def === 'shikigami_fox' && e.team === 'player');
    expect(fox).toHaveLength(1);
    expect(fox[0]?.tick).toBe(0);
  });

  it('the seal stuns every enemy around its target', () => {
    const r = battle(
      [setup('grand_onmyoji', 3, 0, mana)],
      [setup('t_dummy', 3, 5), setup('t_dummy', 4, 5), setup('t_dummy', 0, 1)],
    );
    const cast = eventsOf(r, 'abilityCast')[0];
    const stunned = eventsOf(r, 'statusApplied').filter((e) => e.status === 'stun' && e.tick === cast?.tick);
    expect(stunned).toHaveLength(2);
  });
});
