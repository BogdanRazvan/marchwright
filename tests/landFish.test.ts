import { Group, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { layLand } from '../src/render3d/arenaLand';
import { buildLife } from '../src/render3d/arenaLife';

// Spec 0077: fish leap now and then from the river; never from a frozen one, and never far above it.
const E = 4;
const river = (frozen: boolean) => ({
  pts: Array.from({ length: 40 }, (_, i) => [-20 + i, -9] as [number, number]),
  width: 2.2,
  frozen,
});

describe('fish in the river', () => {
  it('hands the arena open water off the board, none when frozen', () => {
    const open = layLand(
      new Group(),
      { season: 'summer', things: [], roads: [], river: river(false) },
      'meadow',
      E,
    );
    expect(open.water.length).toBeGreaterThan(4);
    for (const [x, , z] of open.water) expect(Math.max(Math.abs(x), Math.abs(z))).toBeGreaterThan(E + 1.5);
    const ice = layLand(
      new Group(),
      { season: 'winter', things: [], roads: [], river: river(true) },
      'snow',
      E,
    );
    expect(ice.water).toHaveLength(0);
  });

  it('leaps a fish out now and then, in a low arc over the water', () => {
    const water = layLand(
      new Group(),
      { season: 'summer', things: [], roads: [], river: river(false) },
      'meadow',
      E,
    ).water.map(([x, y, z]) => new Vector3(x, y, z));
    const life = buildLife('land_summer', E, { water });
    const fish: Group[] = [];
    life.group.traverse((o) => {
      if (o.name === 'fish') fish.push(o as Group);
    });
    expect(fish.length).toBeGreaterThan(0);
    let air = 0;
    const frames = 600;
    for (let k = 0; k < frames; k++) {
      life.update(k * 0.1);
      for (const f of fish)
        if (f.visible) {
          air++;
          expect(f.position.y).toBeLessThan((water[0]?.y ?? 0) + 0.6);
        }
    }
    // Some leaps in a minute, but a fish is out of the water only a short while.
    expect(air).toBeGreaterThan(5);
    expect(air).toBeLessThan(frames * fish.length * 0.2);
  });
});
