import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { characters } from '../src/content/characters';
import { RARITY_NAMES } from '../src/content/characters/define';
import { config } from '../src/content/config';
import { contentDb } from '../src/content';
import { buildContentIndex } from '../src/core/content';

const byId = new Map(characters.map((c) => [c.id, c]));
const dir = new URL('../src/content/characters/', import.meta.url);

describe('character files', () => {
  it('lists every file under src/content/characters in the index, one character per file', () => {
    const files: string[] = [];
    for (const f of readdirSync(dir, { withFileTypes: true }))
      if (f.isDirectory())
        for (const name of readdirSync(new URL(`${f.name}/`, dir)))
          if (name.endsWith('.ts')) files.push(`${f.name}/${name.slice(0, -3)}`);
    const listed = characters.map((c) => `${c.faction}/${c.id}`);
    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual([...files].sort());
  });

  it('builds every unit from a character file', () => {
    expect(Object.keys(contentDb.units).sort()).toEqual(characters.map((c) => c.id).sort());
  });

  it('gives every character all six sections', () => {
    const statKeys = [
      'maxHp',
      'armor',
      'magicResist',
      'moveSpeed',
      'turnSpeed',
      'attackDamage',
      'attackSpeed',
      'range',
      'maxMana',
      'startingMana',
    ] as const;
    for (const c of characters) {
      expect(c.looks.body, c.id).toBeTruthy();
      expect(c.looks.height, c.id).toBeGreaterThan(0);
      expect(c.looks.clips.idle, c.id).toBeTruthy();
      for (const k of statKeys) expect(typeof c.stats[k], `${c.id} ${k}`).toBe('number');
      expect(c.stats.range, c.id).toBeGreaterThanOrEqual(1);
      expect(c.stats.turnSpeed, c.id).toBeGreaterThan(0);
      expect(c.abilities.cast.steps.length, c.id).toBeGreaterThan(0);
      expect(Array.isArray(c.upgrade), c.id).toBe(true);
      expect([1, 2, 3, 4], c.id).toContain(c.stars);
      expect(RARITY_NAMES, c.id).toContain(c.rarity);
    }
  });
});

describe('upgrades and stars', () => {
  it('upgrades to one or two characters one star higher, with the same faction and rarity', () => {
    for (const c of characters) {
      if (c.pool !== 'player') continue;
      // Below 4 stars a character upgrades, unless it is marked as the top of a shorter line.
      if (c.stars === config.units.maxStars || c.lineEnds) expect(c.upgrade, c.id).toEqual([]);
      else expect(c.upgrade.length, c.id).toBeGreaterThanOrEqual(1);
      expect(c.upgrade.length, c.id).toBeLessThanOrEqual(2);
      for (const id of c.upgrade) {
        const to = byId.get(id);
        expect(to, `${c.id} -> ${id}`).toBeDefined();
        expect([to?.stars, to?.faction, to?.rarity]).toEqual([c.stars + 1, c.faction, c.rarity]);
      }
    }
  });

  it('caps stars at 4: 4 star characters do not evolve; lines that stop sooner end in one with no upgrade', () => {
    expect(config.units.maxStars).toBe(4);
    for (const c of characters.filter((x) => x.pool === 'player')) {
      if (c.stars === config.units.maxStars) expect(c.upgrade, c.id).toEqual([]);
      for (const id of c.upgrade) expect(byId.get(id)?.stars, c.id).toBe(c.stars + 1);
    }
    expect(
      characters.filter((c) => c.faction === 'templars' && c.pool === 'player').every((c) => c.stars <= 3),
    ).toBe(true);
    // Nine 1 star units make a 3 star one: see "nine 1 star units make one 3 star unit" in run.test.ts.
  });

  it('an evolution casting its base ability id casts the very same object (or has its own id)', () => {
    const parent = new Map<string, string>();
    for (const c of characters) for (const to of c.upgrade) parent.set(to, c.id);
    for (const c of characters) {
      const base = byId.get(parent.get(c.id) ?? '')?.abilities.cast;
      if (base && base.id === c.abilities.cast.id) expect(c.abilities.cast, c.id).toBe(base);
    }
  });
});

describe('rarity', () => {
  it('maps base rarity from price: common and rare characters exist', () => {
    const base = characters.filter((c) => c.pool === 'player' && c.stars === 1);
    for (const c of base) expect(c.rarity, c.id).toBe(RARITY_NAMES[c.cost - 1]);
    // Every rarity has a character: the Ofuda Scribe is the first unique (spec 0029).
    for (const r of ['common', 'rare', 'unique', 'legendary'] as const)
      expect(
        base.some((c) => c.rarity === r),
        r,
      ).toBe(true);
  });

  it('has odds for every rarity on every floor, common and rare only at the start, rarer later', () => {
    const odds = config.economy.rarityOdds;
    const floors = contentDb.acts[0]?.map.floors ?? 0;
    expect(odds.length).toBeGreaterThanOrEqual(floors);
    for (const row of odds) expect(row).toHaveLength(config.units.rarities.length);
    const first = odds[0] ?? [];
    expect((first[0] ?? 0) > 0 && (first[1] ?? 0) > 0).toBe(true);
    expect(first.slice(2).every((w) => w === 0)).toBe(true);
    // Each rarity above common grows (never shrinks) as the act goes on.
    const share = (row: readonly number[], r: number): number =>
      (row[r] ?? 0) / row.reduce((a, b) => a + b, 0);
    for (let r = 1; r < config.units.rarities.length; r++)
      for (let f = 1; f < odds.length; f++)
        expect(share(odds[f] ?? [], r), `rarity ${r + 1} floor ${f + 1}`).toBeGreaterThanOrEqual(
          share(odds[f - 1] ?? [], r),
        );
  });

  it('rejects broken stars, rarity and odds', () => {
    const squire = contentDb.units.genin!;
    const bad = {
      ...contentDb,
      units: { ...contentDb.units, genin: { ...squire, stars: 5, rarity: 9 } },
    };
    expect(() => buildContentIndex(bad, config)).toThrow(/stars 5 outside 1\.\.4[\s\S]*rarity 9/);
    const shortOdds = { ...config, economy: { ...config.economy, rarityOdds: [[100, 0, 0]] } };
    expect(() => buildContentIndex(contentDb, shortOdds)).toThrow(/rarityOdds/);
    const target = squire.evolvesInto[0]!;
    const rarityJump = {
      ...contentDb,
      units: { ...contentDb.units, [target]: { ...contentDb.units[target]!, rarity: 3 } },
    };
    expect(() => buildContentIndex(rarityJump, config)).toThrow(/must keep its rarity/);
    const frozen = {
      ...contentDb,
      units: { ...contentDb.units, genin: { ...squire, stats: { ...squire.stats, turnSpeed: 0 } } },
    };
    expect(() => buildContentIndex(frozen, config)).toThrow(/turnSpeed must be positive/);
    // A 4 star unit that evolves further (none exist now: made from a 3 star one).
    const top = Object.values(contentDb.units).find((u) => u.pool === 'player' && u.stars === 3)!;
    const beyond = {
      ...contentDb,
      units: { ...contentDb.units, [top.id]: { ...top, stars: 4, evolvesInto: [squire.id] } },
    };
    expect(() => buildContentIndex(beyond, config)).toThrow(/cannot evolve further/);
    // A dead end below 4 stars is an error unless the line is marked as ending there.
    const two = contentDb.units[squire.evolvesInto[0]!]!;
    const deadEnd = { ...contentDb, units: { ...contentDb.units, [two.id]: { ...two, evolvesInto: [] } } };
    expect(() => buildContentIndex(deadEnd, config)).toThrow(/needs an upgrade/);
    const marked = {
      ...contentDb,
      units: { ...contentDb.units, [two.id]: { ...two, evolvesInto: [], lineEnds: true } },
    };
    expect(() => buildContentIndex(marked, config)).not.toThrow(/needs an upgrade/);
  });
});
