import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TRAIT_MARKS, traitMarkSvg } from '../src/art/traitMarks';
import { contentDb } from '../src/content';

const luminance = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string): number => {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const distance = (a: string, b: string): number =>
  Math.hypot(
    ...[1, 3, 5].map((i) => Number.parseInt(a.slice(i, i + 2), 16) - Number.parseInt(b.slice(i, i + 2), 16)),
  );

const traits = Object.values(contentDb.traits);
const entries = Object.entries(TRAIT_MARKS);

describe('faction and class icons (spec 0168)', () => {
  it.each(traits.map((t) => [t.id, t] as const))('%s has a mark, and its file matches it', (id, t) => {
    const svg = traitMarkSvg(id, t.kind);
    expect(svg, `add ${id} to TRAIT_MARKS`).not.toBeNull();
    const file = readFileSync(new URL(`../src/assets/traits/${id}.svg`, import.meta.url), 'utf8');
    expect(file, 'run npm run trait-art').toBe(svg);
  });

  it.each(entries)('%s stands out from its coin', (_, m) => {
    expect(contrast(m.mark, m.coin)).toBeGreaterThanOrEqual(3);
  });

  it('gives every trait its own mark and its own coin colour', () => {
    expect(new Set(entries.map(([, m]) => JSON.stringify(m.paths))).size).toBe(entries.length);
    for (const [a, x] of entries)
      for (const [b, y] of entries)
        if (a < b) expect(distance(x.coin, y.coin), `${a} and ${b}`).toBeGreaterThan(20);
  });
});
