import { describe, expect, it } from 'vitest';
import { nodeIcons } from '../src/ui/nodeIcons';
import { nodeColors } from '../src/ui/theme';

describe('map place icons (spec 0063)', () => {
  it('gives every kind of place an icon and a colour', () => {
    expect(Object.keys(nodeIcons).sort()).toEqual(Object.keys(nodeColors).sort());
  });
  it('uses a different icon for every kind', () => {
    const names = Object.values(nodeIcons).map(([name]) => name);
    expect(new Set(names).size).toBe(names.length);
  });
  it('keeps each icon one path of real data', () => {
    for (const [, d] of Object.values(nodeIcons)) {
      expect(d).toMatch(/^[Mm]/);
      expect(d.length).toBeGreaterThan(100);
    }
  });
});
