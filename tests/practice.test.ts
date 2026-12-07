import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { choices, type NodeType } from '../src/core';
import { LEGEND_ORDER } from '../src/ui/format';
import { placeIsNext, runBefore } from '../src/tools/practice';

// Spec 0089: the testing area's places tab can reach every kind of place on the map.
describe('practice runs', () => {
  const ctx = createGameCtx();

  it('reaches a run with each kind of place one step away', { timeout: 60_000 }, () => {
    for (const type of LEGEND_ORDER as NodeType[]) {
      const s = runBefore(ctx, type, 7);
      expect(s, type).not.toBeNull();
      if (!s) continue;
      expect(placeIsNext(s, type)).toBe(true);
      expect(choices(s).some((id) => s.map.nodes[id]?.type === type)).toBe(true);
      expect(s.units.length).toBeGreaterThan(0);
    }
  });

  it('gives the same run for the same seed', () => {
    const a = runBefore(ctx, 'shop', 11);
    const b = runBefore(ctx, 'shop', 11);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});
