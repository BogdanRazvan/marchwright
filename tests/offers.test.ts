import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { playerUnitPool, rollUnitOffer } from '../src/core/run/offers';
import { createRng } from '../src/core/rng';
import { newRun } from '../src/core/run/run';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';

const ctx = createGameCtx();
const units = ctx.content.db.units;

/** Rarity counts over many offers on one floor. */
function rarities(floor: number, rolls = 400): number[] {
  const counts = [0, 0, 0, 0];
  const rng = createRng(floor * 101);
  for (let i = 0; i < rolls; i++)
    for (const id of rollUnitOffer(ctx, floor, 3, rng)) counts[(units[id]?.rarity ?? 1) - 1]! += 1;
  return counts;
}

describe('offers by rarity', () => {
  it('only offers 1 star player characters', () => {
    const rng = createRng(5);
    for (let f = 1; f <= 15; f++)
      for (const id of rollUnitOffer(ctx, f, 5, rng))
        expect(units[id]).toMatchObject({ stars: 1, pool: 'player' });
  });

  it('opens on common and rare only', () => {
    const [common, rare, unique, legendary] = rarities(1);
    expect(common).toBeGreaterThan(rare ?? 0);
    expect(rare).toBeGreaterThan(0);
    expect((unique ?? 0) + (legendary ?? 0)).toBe(0);
  });

  it('offers higher rarities more often later in the act', () => {
    const early = rarities(2);
    const late = rarities(14);
    const share = (c: number[], i: number): number => (c[i] ?? 0) / c.reduce((a, b) => a + b, 0);
    expect(share(late, 1)).toBeGreaterThan(share(early, 1));
    expect(share(late, 2)).toBeGreaterThan(0.2);
    expect(share(early, 2)).toBe(0);
  });

  it('starts the run with a draft of common and rare characters', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 40; seed++) {
      const s = newRun(ctx, seed);
      if (s.phase.kind !== 'draft') throw new Error('expected draft');
      for (const id of s.phase.offer) seen.add(units[id]?.rarity ?? 0);
    }
    expect([...seen].sort()).toEqual([1, 2]);
  });

  it('filters the pool by rarity or by cost', () => {
    for (const id of playerUnitPool(ctx, { rarity: 2 })) expect(units[id]?.rarity).toBe(2);
    for (const id of playerUnitPool(ctx, { cost: 3 })) expect(units[id]?.cost).toBe(3);
  });
});

describe('saves from before the character files', () => {
  it('load: unit ids did not change', () => {
    let s: RunState = newRun(ctx, 11);
    for (let i = 0; i < 60 && s.phase.kind !== 'map'; i++) s = botStep(ctx, s, { picks: [] });
    expect(s.phase.kind).toBe('map');
    // Ids every earlier build used: commons and an evolution, across factions.
    const old = ['sworn_squire', 'ninja_initiate', 'robot_engineer', 'mage_apprentice', 'grand_squire'];
    for (const id of old) expect(units[id], id).toBeDefined();
    const run: RunState = { ...s, units: s.units.map((u, i) => ({ ...u, def: old[i % old.length]! })) };
    const loaded = loadSave(ctx, serializeSave(run, 1));
    expect(loaded.ok).toBe(true);
    if (loaded.ok) expect(loaded.run.units.map((u) => u.def)).toEqual(run.units.map((u) => u.def));
  });
});
