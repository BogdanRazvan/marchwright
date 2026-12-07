import { describe, expect, it } from 'vitest';
import { BENCH_LOOK, benchTaken, buildBenchSlots, legXs } from '../src/render3d/benchLook';
import { createWorldLook } from '../src/render3d/ink';
import { Box3, type Mesh } from 'three';

const row = (n: number) => Array.from({ length: n }, (_, i) => ({ x: i - (n - 1) / 2, z: 5 }));

describe('the bench look (design pick D, wooden bench)', () => {
  it('marks the bench slots that hold a unit, ignoring board spots and bad indices', () => {
    expect(
      benchTaken(4, [
        { kind: 'bench', index: 1 },
        { kind: 'board' },
        { kind: 'bench', index: 3 },
        { kind: 'bench', index: 9 },
      ]),
    ).toEqual([false, true, false, true]);
    expect(benchTaken(0, [{ kind: 'bench', index: 0 }])).toEqual([]);
  });

  it('builds one seat spanning every place, its top where units stand', () => {
    const b = buildBenchSlots(row(8), createWorldLook());
    const seat = b.group.getObjectByName('bench-seat') as Mesh;
    const box = new Box3().setFromObject(seat);
    expect(box.max.y).toBeCloseTo(BENCH_LOOK.seat.top);
    expect(box.min.x).toBeLessThan(-3.5 + 0.01 - 0.4);
    expect(box.max.x).toBeGreaterThan(3.5 + 0.4);
    b.dispose();
  });

  it('spreads leg pairs evenly from end to end, at least two pairs', () => {
    expect(legXs(0, 8, 8)).toHaveLength(4);
    expect(legXs(0, 2, 1)).toHaveLength(2);
    const xs = legXs(0, 8, 8);
    expect(xs[0]).toBeCloseTo(BENCH_LOOK.leg.inset);
    expect(xs.at(-1)).toBeCloseTo(8 - BENCH_LOOK.leg.inset);
  });

  it('shows a chalk cross only on the empty places', () => {
    const b = buildBenchSlots(row(2), createWorldLook());
    const arms = (b.group.children as Mesh[]).filter((m) => m.renderOrder === 1);
    expect(arms).toHaveLength(4);
    b.setTaken([true, false]);
    expect(arms.map((m) => m.visible)).toEqual([false, false, true, true]);
    b.setTaken([false, true]);
    expect(arms.map((m) => m.visible)).toEqual([true, true, false, false]);
    b.dispose();
  });

  it('builds nothing but an empty group for a bench of no places', () => {
    const b = buildBenchSlots([], createWorldLook());
    expect(b.group.children).toHaveLength(0);
    b.dispose();
  });
});
