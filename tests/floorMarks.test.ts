import { describe, expect, it } from 'vitest';
import { BENCH_LOOK } from '../src/render3d/benchLook';
import { FLOOR_MARKS, floorMarksTurn } from '../src/render3d/floorMarks';

describe('faction and class marks painted on the board (spec 0171)', () => {
  it('lie toward the camera at the opening angle', () => {
    expect(floorMarksTurn(58, 0)).toBe(0);
  });

  it('follow the camera round, one quarter at a time', () => {
    expect(floorMarksTurn(180, 0)).toBe(1);
    expect(floorMarksTurn(0, 0)).toBe(-1);
    expect(floorMarksTurn(-90, -1)).toBe(-2);
  });

  it('do not flip back and forth around a corner', () => {
    expect(floorMarksTurn(44, 0)).toBe(0);
    expect(floorMarksTurn(30, 0)).toBe(-1);
    expect(floorMarksTurn(46, -1)).toBe(-1);
  });

  it('stay inside the cell, clear of each other, and on the bench seat', () => {
    const { size, front, side, benchScale } = FLOOR_MARKS;
    expect(front + size / 2).toBeLessThanOrEqual(0.5);
    expect(side + size / 2).toBeLessThanOrEqual(0.5);
    expect(side * 2).toBeGreaterThanOrEqual(size);
    // A boss's reach over its cell, but not onto the marks of the units beside or in front of it.
    const { boss } = FLOOR_MARKS;
    expect(boss.size).toBeGreaterThan(size);
    expect(boss.side + boss.size / 2).toBeLessThanOrEqual(1 - side - size / 2);
    expect(boss.front + boss.size / 2).toBeLessThanOrEqual(1 + front - size / 2);
    expect((side + size / 2) * benchScale).toBeLessThanOrEqual(BENCH_LOOK.seat.depth / 2);
  });
});
