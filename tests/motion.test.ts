import { describe, expect, it } from 'vitest';
import { stepBob, weightedStep } from '../src/render3d/motion';

const slope = (f: (m: number) => number, m: number): number => (f(m + 1e-4) - f(m - 1e-4)) / 2e-4;

describe('weighted steps (spec 0070 C)', () => {
  it('starts and ends on the cells', () => {
    for (const [a, b] of [
      [true, true],
      [true, false],
      [false, true],
      [false, false],
    ] as const) {
      expect(weightedStep(0, a, b)).toBe(0);
      expect(weightedStep(1, a, b)).toBe(1);
    }
  });
  it('eases from rest and to rest', () => {
    expect(slope((m) => weightedStep(m, true, true), 1e-4)).toBeLessThan(0.01);
    expect(slope((m) => weightedStep(m, true, true), 1 - 1e-4)).toBeLessThan(0.01);
  });
  it('carries full speed through a joined end, so chained steps never stutter', () => {
    expect(slope((m) => weightedStep(m, true, false), 1 - 1e-4)).toBeCloseTo(1, 2);
    expect(slope((m) => weightedStep(m, false, true), 1e-4)).toBeCloseTo(1, 2);
    expect(weightedStep(0.3, false, false)).toBeCloseTo(0.3);
  });
  it('clamps outside the step', () => {
    expect(weightedStep(-1, true, true)).toBe(0);
    expect(weightedStep(2, false, false)).toBe(1);
  });
  it('hops once per cell', () => {
    expect(stepBob(0)).toBe(0);
    expect(stepBob(0.5)).toBeCloseTo(1);
    expect(stepBob(1)).toBeCloseTo(0);
  });
});
