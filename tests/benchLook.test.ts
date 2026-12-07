import { describe, expect, it } from 'vitest';
import { BENCH_LOOK, benchTaken, buildBenchSlots } from '../src/render3d/benchLook';
import { createWorldLook } from '../src/render3d/ink';
import type { Mesh } from 'three';

describe('the bench look (design pick A)', () => {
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

  it('shows a solid slab on a taken slot and a dashed, half-clear one on an empty slot', () => {
    const b = buildBenchSlots(
      [
        { x: 0, z: 0 },
        { x: 1, z: 0 },
      ],
      createWorldLook(),
    );
    // Per slot: shadow, solid slab, ink square, empty slab, dashed outline.
    const kids = b.group.children as Mesh[];
    expect(kids).toHaveLength(10);
    const slot = (i: number) => kids.slice(i * 5, i * 5 + 5);
    b.setTaken([true, false]);
    expect(slot(0).map((m) => m.visible)).toEqual([true, true, true, false, false]);
    expect(slot(1).map((m) => m.visible)).toEqual([true, false, false, true, true]);
    b.setTaken([false, true]);
    expect(slot(0)[1]?.visible).toBe(false);
    expect(slot(1)[1]?.visible).toBe(true);
    b.dispose();
  });

  it('keeps the slabs in the board sand tone, darker than the old white paper', () => {
    expect(BENCH_LOOK.color).not.toBe(0xd8c7a0);
    expect(BENCH_LOOK.empty.height).toBeLessThan(BENCH_LOOK.taken.height);
  });
});
