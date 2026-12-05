import { describe, expect, it } from 'vitest';
import { HOLD, holdUnit, releaseUnit, swingStep, useHold, type Swing } from '../src/ui/hold';

const at = (x: number, y = 0): Swing => ({ x, y, vx: 0, angle: 0, spin: 0, trail: 0 });
const run = (s: Swing, tx: number, ty: number, sec: number): void => {
  for (let t = 0; t < sec; t += 1 / 60) swingStep(s, tx, ty, 1 / 60);
};

describe('hanging drag swing (spec 0066)', () => {
  it('a grip pulled right leaves the feet behind, to the left', () => {
    const s = at(0);
    run(s, 300, 0, 0.12);
    expect(s.angle + s.trail).toBeLessThan(-0.1);
  });

  it('a grip pulled left swings the feet right', () => {
    const s = at(0);
    run(s, -300, 0, 0.12);
    expect(s.angle + s.trail).toBeGreaterThan(0.1);
  });

  it('settles back to hanging straight once the cursor stops', () => {
    const s = at(0);
    run(s, 400, 120, 0.2);
    run(s, 400, 120, 4);
    expect(Math.abs(s.angle)).toBeLessThan(0.01);
    expect(Math.abs(s.trail)).toBeLessThan(0.01);
    expect(s.x).toBeCloseTo(400, 1);
    expect(s.y).toBeCloseTo(120, 1);
  });

  it('never swings past the cap, however wild the cursor', () => {
    const s = at(0);
    for (let i = 0; i < 120; i++) {
      swingStep(s, i % 2 ? 2000 : -2000, 0, 1 / 60);
      expect(Math.abs(s.angle)).toBeLessThanOrEqual(HOLD.max);
    }
  });

  it('ignores a zero or negative time step', () => {
    const s = at(5);
    swingStep(s, 500, 500, 0);
    expect(s).toEqual(at(5));
  });

  it('holds the carried unit until the drag source reports its end', () => {
    let onEnd: (() => void) | undefined;
    const e = {
      clientX: 10,
      clientY: 20,
      dataTransfer: { setDragImage: () => undefined },
      currentTarget: { addEventListener: (_: string, f: () => void) => (onEnd = f) },
    };
    holdUnit(e as unknown as Parameters<typeof holdUnit>[0], 'squire', 7);
    expect(useHold.getState().held).toEqual({ def: 'squire', key: 7, x: 10, y: 20 });
    onEnd?.();
    expect(useHold.getState().held).toBeNull();
    releaseUnit();
    expect(useHold.getState().held).toBeNull();
  });
});
