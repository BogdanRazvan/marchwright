import { describe, expect, it } from 'vitest';
import type { BattleEvent } from '../src/core';
import { DIRECTOR, finalBlow, finalWeight, slowFactor } from '../src/render3d/director';

describe('battle director (spec 0070 H)', () => {
  it('finds the last fall as the final blow', () => {
    const events = [
      { type: 'unitDied', tick: 40, uid: 3, killer: 1 },
      { type: 'mana', tick: 41, uid: 1, mana: 10 },
      { type: 'unitDied', tick: 90, uid: 5, killer: 2 },
      { type: 'battleEnded', tick: 90 },
    ] as unknown as BattleEvent[];
    expect(finalBlow(events)).toEqual({ tick: 90, uid: 5 });
    expect(finalBlow([])).toBeNull();
  });
  it('eases slow motion on before the blow and holds it a moment after', () => {
    expect(finalWeight(10 - DIRECTOR.slowBefore - 0.01, 10)).toBe(0);
    const mid = finalWeight(10 - DIRECTOR.slowBefore / 2, 10);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    expect(finalWeight(10, 10)).toBe(1);
    expect(finalWeight(10 + DIRECTOR.slowAfter / 2, 10)).toBe(1);
    expect(finalWeight(10 + DIRECTOR.slowAfter + 0.01, 10)).toBe(0);
  });
  it('slows battle time to the set factor at the blow', () => {
    expect(slowFactor(0)).toBe(1);
    expect(slowFactor(1)).toBeCloseTo(DIRECTOR.slow);
  });
});
