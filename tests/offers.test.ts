import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { playerUnitPool, rollUnitOffer } from '../src/core/run/offers';
import { createRng } from '../src/core/rng';
import { newRun } from '../src/core/run/run';
import { loadSave } from '../src/core/run/save';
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
  const fixture = (name: string): string =>
    readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

  it('keeps every unit id the old build had, except the templars and ninjas that were replaced', () => {
    const old = JSON.parse(fixture('unit-ids-before-character-files.json')) as string[];
    expect(old.length).toBe(219);
    // Spec 0004 replaced these; a save holding one falls back to a new run.
    const removed = new Set([
      'exalted_arbalist',
      'exalted_crusader',
      'exalted_high_templar',
      'exalted_squire',
      'grand_arbalist',
      'grand_crusader',
      'grand_high_templar',
      'grand_squire',
      'hallowed_arbalist',
      'hallowed_crusader',
      'hallowed_high_templar',
      'hallowed_squire',
      'oathbound_arbalist',
      'oathbound_crusader',
      'oathbound_high_templar',
      'oathbound_squire',
      'saint_arbalist',
      'saint_crusader',
      'saint_high_templar',
      'saint_squire',
      'sworn_arbalist',
      'sworn_crusader',
      'sworn_high_templar',
      'sworn_squire',
      'templar_arbalist',
      'templar_crusader',
      'templar_high',
      'templar_squire',
      // Spec 0013 replaced the ninjas with the Eastern Empire.
      ...old.filter((id) => /^(ninja|silent|veiled|midnight|phantom|ghost|kage)_/.test(id)),
    ]);
    expect(removed.size).toBe(28 + 63);
    for (const id of old) if (!removed.has(id)) expect(units[id], id).toBeDefined();
    for (const id of removed) expect(units[id], id).toBeUndefined();
  });

  it('drops a save written by the old build that holds a ninja (a new run starts instead)', () => {
    const loaded = loadSave(ctx, fixture('save-before-character-files.json'));
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) expect(loaded.reason).toContain('unit');
  });

  it('loads a save written by the old build, with its evolved units', () => {
    // The same save without its ninjas (spec 0013 removed them).
    const raw = JSON.parse(fixture('save-before-character-files.json')) as { run: RunState };
    const json = JSON.stringify({
      ...raw,
      run: { ...raw.run, units: raw.run.units.filter((u) => units[u.def] !== undefined) },
    });
    const before = (JSON.parse(json) as { run: RunState }).run;
    const loaded = loadSave(ctx, json);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.run.units.map((u) => u.def)).toEqual(before.units.map((u) => u.def));
    expect(loaded.run.units.some((u) => (units[u.def]?.stars ?? 1) >= 2)).toBe(true);
    // And the run carries on.
    let s = loaded.run;
    for (let i = 0; i < 20 && s.phase.kind !== 'ended'; i++) s = botStep(ctx, s, { picks: [] });
    expect(s.phase.kind).not.toBe('draft');
  });
});
