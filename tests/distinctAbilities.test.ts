import { describe, expect, it } from 'vitest';
import type { UnitDef } from '../src/core';
import { ctx } from './helpers';

/**
 * Distinct abilities (spec 0166): what a unit does, told by its data with every number and every text taken out.
 * Two units with the same shape do the same thing, only harder or softer.
 */
const { units, abilities } = ctx.content.db;
const TEXT = new Set(['id', 'name', 'role', 'description', 'tags']);

/** `v` without its numbers and texts; keys in order, so the same data always reads the same. */
function shape(v: unknown): unknown {
  if (typeof v === 'number') return '#';
  if (Array.isArray(v)) return v.every((x) => typeof x === 'number') ? '#' : v.map(shape);
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.entries(v)
        .filter(([k]) => !TEXT.has(k))
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([k, x]) => [k, shape(x)]),
    );
  return v;
}
/** Units without mana name a skill they never cast. */
const skill = (u: UnitDef) =>
  u.ability && u.stats.maxMana > 0 ? JSON.stringify(shape(abilities[u.ability]?.steps)) : null;
const passive = (u: UnitDef) => (u.passive ? JSON.stringify(shape(u.passive)) : null);

/**
 * Upgrades that still only raise numbers. In each of these lines the other upgrade changes something, so spec 0166 left
 * them out; take a line off when its upgrade gets something new, and don't add one.
 */
const NUMBERS_ONLY = [
  'acolyte > zealot',
  'bone_collector > ossuary_keeper',
  'dune_warden > sandstorm_lord',
  'hearth_witch > hollow_witch',
  'ice_priest > winter_lord',
  'knight > knight_brother',
  'legate > consul',
  'plague_bearer > pestilent',
  'princeps > triarius',
  'shadow_vizier > vizier_of_night',
  'silvered_sister > mirror_saint',
  'thunderer > boomgunner',
  'wyrm_guard > dragon_knight',
];

const player = Object.values(units).filter((u) => u.pool === 'player');
const base = player.filter((u) => u.stars === 1);

describe('distinct abilities', () => {
  it.each([
    ['skill', skill],
    ['passive', passive],
  ] as const)('no two 1 star units share a %s that differs only in numbers', (_, of) => {
    const seen = new Map<string, string[]>();
    for (const u of base) {
      const s = of(u);
      if (s) seen.set(s, [...(seen.get(s) ?? []), u.id]);
    }
    expect([...seen.values()].filter((ids) => ids.length > 1)).toEqual([]);
  });

  it('an upgrade moves on the board like the piece it came from', () => {
    for (const u of player)
      for (const id of u.evolvesInto ?? [])
        expect(units[id]!.passive?.piece?.kind, `${u.id} > ${id}`).toBe(u.passive?.piece?.kind);
  });

  it('each star changes how the unit plays, but for the upgrades listed above', () => {
    const same = player.flatMap((u) =>
      (u.evolvesInto ?? [])
        .map((id) => units[id]!)
        .filter((next) => skill(next) === skill(u) && passive(next) === passive(u))
        .map((next) => `${u.id} > ${next.id}`),
    );
    expect(same.sort()).toEqual(NUMBERS_ONLY);
  });
});
