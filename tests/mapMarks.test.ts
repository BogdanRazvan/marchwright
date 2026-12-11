import { describe, expect, it } from 'vitest';
import { flamePath, frames, inkPath, MARK_STYLES, markStyle, runWithLook } from '../src/ui/mapMarks';
import { createGameCtx } from '../src/content';
import { choices } from '../src/core';
import { markColors, nodeColors } from '../src/ui/theme';

// Spec 0062, round 4: each run marks its map in one of four looks.
describe('map marks', () => {
  it('gives a run the same look every time, and spreads the looks evenly over runs', () => {
    const count: Record<string, number> = {};
    for (let seed = 0; seed < 4000; seed++) {
      const look = markStyle(seed);
      expect(markStyle(seed)).toBe(look);
      count[look] = (count[look] ?? 0) + 1;
    }
    for (const look of MARK_STYLES) {
      expect(count[look]).toBeGreaterThan(850);
      expect(count[look]).toBeLessThan(1150);
    }
  });

  it('draws moving shapes whose frames all match, so they morph, and which loop', () => {
    for (const shape of [(f: number) => inkPath('2:3', 41, f), (f: number) => flamePath('outer', f)]) {
      const all = frames(shape).split(';');
      const commands = all.map((d) => d.replace(/[^A-Z]/g, ''));
      expect(new Set(commands).size).toBe(1);
      expect(all[all.length - 1]).toBe(all[0]);
      expect(new Set(all).size).toBe(all.length - 1);
    }
  });

  it('has a colour for every kind of place', () => {
    expect(Object.keys(markColors).sort()).toEqual(Object.keys(nodeColors).sort());
  });

  it('finds a run of any look for the testing area, standing at a fork', () => {
    const ctx = createGameCtx();
    for (const look of MARK_STYLES) {
      const run = runWithLook(ctx, look, 12345);
      expect(markStyle(run.seed)).toBe(look);
      expect(run.phase.kind).toBe('map');
      expect(choices(run).length).toBeGreaterThan(1);
    }
  });
});
