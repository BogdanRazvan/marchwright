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
/** A passive with nothing in it only tells what the unit's own data does (whom it aims at, whom it heals). */
const passive = (u: UnitDef) => {
  const s = u.passive ? JSON.stringify(shape(u.passive)) : null;
  return s === '{}' ? null : s;
};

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

  /** The unit a line starts from. */
  const before = new Map(player.flatMap((u) => (u.evolvesInto ?? []).map((id) => [id, u.id] as const)));
  const line = (id: string): string => (before.has(id) ? line(before.get(id)!) : id);

  it.each([
    ['skill', skill],
    ['passive', passive],
  ] as const)('no two lines share a %s at any star', (_, of) => {
    const seen = new Map<string, string[]>();
    for (const u of player) {
      const s = of(u);
      if (s) seen.set(s, [...(seen.get(s) ?? []), u.id]);
    }
    expect([...seen.values()].filter((ids) => new Set(ids.map(line)).size > 1)).toEqual([]);
  });

  it('no two units share a name, and no two lines a skill name', () => {
    const plain = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
    const units = new Map<string, string[]>();
    const names = new Map<string, Set<string>>();
    for (const u of player) {
      units.set(plain(u.name), [...(units.get(plain(u.name)) ?? []), u.id]);
      const skillName = u.stats.maxMana > 0 && u.ability ? abilities[u.ability]?.name : undefined;
      for (const n of [skillName, u.passive?.name])
        if (n) names.set(plain(n), (names.get(plain(n)) ?? new Set()).add(line(u.id)));
    }
    expect([...units.values()].filter((ids) => ids.length > 1)).toEqual([]);
    expect([...names].filter(([, lines]) => lines.size > 1).map(([n, l]) => [n, ...l])).toEqual([]);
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
