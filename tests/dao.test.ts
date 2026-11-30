import { describe, expect, it } from 'vitest';
import type { AbilityDef, ContentDb, UnitDef } from '../src/core/defs';
import { createGameCtx } from '../src/content';
import { battle, ctx, eventsOf, setup, testDb, uidOf } from './helpers';

/** The Dao line (spec 0028) and the engine pieces it brought in: mostStars, pickOne, missChance. */
const units = ctx.content.db.units;
const mana = { bonus: { flat: { startingMana: 1000 } } };
const tough = { bonus: { pct: { maxHp: 2000 } } };

describe('Dao line roster', () => {
  it('is one legendary line of three in the Eastern Dynasty, ending at 3 stars', () => {
    expect(units.dao_initiate?.evolvesInto).toEqual(['daoist']);
    expect(units.daoist?.evolvesInto).toEqual(['dao_master']);
    expect(units.dao_master?.evolvesInto).toEqual([]);
    for (const id of ['dao_initiate', 'daoist', 'dao_master']) {
      const u = units[id];
      expect(u?.faction, id).toBe('empire');
      expect(u?.rarity, id).toBe(4);
      expect(u?.stats.range, id).toBe(6);
    }
    expect(units.dao_initiate?.stats.turnSpeed).toBe(336);
    expect(units.daoist?.stats.turnSpeed).toBe(768);
    expect(units.dao_master?.stats.turnSpeed).toBe(768);
    expect(units.dao_initiate?.styles).toEqual(['support', 'disabler']);
    expect(units.daoist?.styles).toEqual(['dps', 'disabler']);
    expect(units.dao_master?.styles).toEqual(['support', 'disabler']);
  });
});

describe('Dao Initiate', () => {
  it('stuns the enemy with the most stars at the start of battle', () => {
    const r = battle(
      [setup('dao_initiate', 3, 0)],
      [setup('t_dummy', 0, 7), setup('knight_brother', 3, 7, tough), setup('t_dummy', 6, 7)],
    );
    const brother = uidOf(r, 'knight_brother', 'enemy');
    const stuns = eventsOf(r, 'statusApplied').filter((e) => e.tick === 0 && e.status === 'stun');
    expect(stuns.map((e) => e.uid)).toEqual([brother]);
  });

  it('picks a random one among enemies tied on stars, so different seeds stun different units', () => {
    const stunned = new Set<number>();
    for (let seed = 1; seed <= 12; seed++) {
      const r = battle([setup('dao_initiate', 3, 0)], [setup('t_dummy', 0, 7), setup('t_dummy', 6, 7)], seed);
      const s = eventsOf(r, 'statusApplied').find((e) => e.tick === 0 && e.status === 'stun');
      if (s) stunned.add(eventsOf(r, 'unitSpawned').find((u) => u.uid === s.uid)?.cell.x ?? -1);
    }
    expect(stunned).toEqual(new Set([0, 6]));
  });

  it('slows its target and blesses the ally with the most stars, not itself', () => {
    const r = battle(
      [setup('dao_initiate', 3, 0, mana), setup('t_striker', 0, 0), setup('knight', 6, 0)],
      [setup('t_dummy', 3, 5)],
    );
    const knight = uidOf(r, 'knight');
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const applied = eventsOf(r, 'statusApplied');
    expect(applied.find((e) => e.status === 'dao_blessing')?.uid).toBe(knight);
    expect(applied.find((e) => e.status === 'dao_slow')?.uid).toBe(dummy);
  });
});

describe('Daoist', () => {
  it('poisons every enemy around its target with its cast', () => {
    const r = battle(
      [setup('daoist', 3, 0, mana)],
      [setup('t_dummy', 3, 6), setup('t_dummy', 4, 6), setup('t_dummy', 0, 3)],
    );
    const first = eventsOf(r, 'abilityCast')[0];
    expect(first).toBeDefined();
    const poisoned = new Set(
      eventsOf(r, 'statusApplied')
        .filter((e) => e.status === 'poison' && e.tick === first?.tick)
        .map((e) => e.uid),
    );
    expect(poisoned.size).toBe(2);
  });

  it('entangles some of the enemies it hits', () => {
    const r = battle([setup('daoist', 3, 0)], [setup('t_dummy', 3, 6)]);
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'root')).toBe(true);
  });
});

describe('Dao Master', () => {
  it('starts every enemy with one element, the same for all of them, varying by fight', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 15; seed++) {
      const r = battle(
        [setup('dao_master', 3, 0)],
        [setup('t_dummy', 0, 7), setup('t_dummy', 3, 7), setup('t_dummy', 6, 7)],
        seed,
      );
      const start = eventsOf(r, 'statusApplied').filter(
        (e) => e.tick === 0 && ['poison', 'frost', 'burn'].includes(e.status),
      );
      expect(start).toHaveLength(3);
      expect(new Set(start.map((e) => e.status)).size).toBe(1);
      seen.add(start[0]?.status ?? '');
    }
    expect(seen).toEqual(new Set(['poison', 'frost', 'burn']));
  });

  it('curses its target: the target misses often and is entangled when it misses', () => {
    const r = battle([setup('dao_master', 3, 0, mana)], [setup('t_striker', 3, 1, tough)]);
    const striker = uidOf(r, 't_striker', 'enemy');
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'dao_curse' && e.uid === striker)).toBe(
      true,
    );
    const misses = eventsOf(r, 'miss').filter((e) => e.uid === striker);
    expect(misses.length).toBeGreaterThan(0);
    const roots = eventsOf(r, 'statusApplied').filter((e) => e.status === 'root' && e.uid === striker);
    expect(roots.length).toBeGreaterThan(0);
    for (const m of misses)
      expect(eventsOf(r, 'damage').some((d) => d.source === striker && d.tick === m.tick)).toBe(false);
  });
});

describe('missChance', () => {
  const sure: AbilityDef = {
    id: 't_sure_miss',
    name: 'Sure miss',
    description: 'Its target always misses.',
    steps: [
      {
        target: { kind: 'currentTarget' },
        effects: [
          { type: 'buff', buff: { id: 't_blind', stacking: 'refresh', stats: { flat: { missChance: 1 } } } },
        ],
      },
    ],
  };
  const blinder: UnitDef = { ...(testDb.units.t_caster as UnitDef), id: 't_blinder', ability: 't_sure_miss' };
  const db: ContentDb = {
    ...testDb,
    units: { ...testDb.units, t_blinder: blinder },
    abilities: { ...testDb.abilities, t_sure_miss: sure },
  };
  const c = createGameCtx(db);

  it('at 1, every basic attack misses and deals nothing', () => {
    const r = battle([setup('t_blinder', 3, 0, { ...mana, ...tough })], [setup('t_striker', 3, 1)], 1, c);
    const striker = uidOf(r, 't_striker', 'enemy');
    const cast = eventsOf(r, 'abilityCast')[0]?.tick ?? 0;
    const after = eventsOf(r, 'damage').filter((d) => d.source === striker && d.tick > cast + 30);
    expect(after).toHaveLength(0);
    expect(eventsOf(r, 'miss').length).toBeGreaterThan(0);
  });
});
