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

  it('each star changes how the unit plays', () => {
    const same = player.flatMap((u) =>
      (u.evolvesInto ?? [])
        .map((id) => units[id]!)
        .filter((next) => skill(next) === skill(u) && passive(next) === passive(u))
        .map((next) => `${u.id} > ${next.id}`),
    );
    expect(same).toEqual([]);
  });
});
