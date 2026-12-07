import { Group, InstancedMesh, Mesh, Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { landHeight } from '../src/render3d/arenaGround';
import { bareLand, layLand, type LandLife } from '../src/render3d/arenaLand';
import { buildLife } from '../src/render3d/arenaLife';
import { landSample, type LandSeason } from '../src/render3d/landSpot';

// Living land (spec 0088): clouds with shadows and rain, herds, carts, rabbits, a fox, deer and ducks
// around a land arena's board, all off the board and as a pure function of time.
const E = 4;
const GROUND = { spring: 'sward', summer: 'meadow', autumn: 'stubble', winter: 'snow' } as const;
const land = (season: LandSeason): LandLife => layLand(new Group(), landSample(season), GROUND[season], E);
const life = (season: LandSeason, l: LandLife = land(season)) =>
  buildLife(`land_${season}`, E, { water: l.water.map(([x, y, z]) => new Vector3(x, y, z)), land: l });
const named = (root: Object3D, name: string): Object3D[] => {
  const out: Object3D[] = [];
  root.traverse((o) => {
    if (o.name === name) out.push(o);
  });
  return out;
};
/** Distance from a point to the board and the bench in front of it. */
const offBoard = (x: number, z: number): number =>
  Math.hypot(Math.max(-E - x, 0, x - E), Math.max(-E - z, 0, z - (E + 1.75)));

describe('living land', () => {
  it('hands the life pastures, grass, trees, roads and open river, all off the board', () => {
    const l = land('summer');
    expect(l.pastures.length).toBeGreaterThan(0);
    expect(l.grass.length).toBeGreaterThan(5);
    expect(l.roads.length).toBeGreaterThan(0);
    expect(l.river.length).toBeGreaterThan(0);
    for (const [x, z, r] of l.pastures) expect(offBoard(x, z) - r).toBeGreaterThan(1);
    for (const [x, z] of l.grass) expect(offBoard(x, z)).toBeGreaterThan(1.9);
    for (const road of l.roads) for (const [x, , z] of road) expect(offBoard(x, z)).toBeGreaterThan(1.5);
    expect(land('winter').river).toHaveLength(0);
    expect(l.height(0, 0)).toBeCloseTo(0.06);
    expect(l.height(12, 9)).toBeCloseTo(landHeight('meadow', 12, 9, E));
  });

  it('drifts clouds of many sizes, a third raining, with shadows that move; dry in winter', () => {
    const summer = life('summer');
    const clouds = [...named(summer.air, 'cloud'), ...named(summer.air, 'rain-cloud')];
    expect(clouds.length).toBeGreaterThanOrEqual(6);
    expect(named(summer.air, 'rain-cloud').length).toBeGreaterThan(1);
    expect(named(summer.air, 'rain').length).toBe(named(summer.air, 'rain-cloud').length);
    const sizes = clouds.map((c) => {
      const g = (c as Mesh).geometry;
      g.computeBoundingSphere();
      return g.boundingSphere?.radius ?? 0;
    });
    expect(Math.max(...sizes) / Math.min(...sizes)).toBeGreaterThan(1.4);
    const shadow = named(summer.air, 'cloud-shadow')[0] as Mesh;
    const before = Array.from(shadow.geometry.getAttribute('position').array);
    summer.update(20);
    expect(Array.from(shadow.geometry.getAttribute('position').array)).not.toEqual(before);
    const winter = life('winter');
    expect(named(winter.air, 'rain')).toHaveLength(0);
    expect(named(winter.air, 'rain-cloud')).toHaveLength(0);
  });

  it('keeps herds, carts, rabbits and the fox off the board, and carts on their road, over time', () => {
    const l = land('summer');
    const lv = life('summer', l);
    const walkers = ['cow', 'sheep', 'cart', 'rabbit', 'fox'].flatMap((n) => named(lv.group, n));
    expect(named(lv.group, 'cart').length).toBeGreaterThan(0);
    expect(named(lv.group, 'cow').length + named(lv.group, 'sheep').length).toBeGreaterThan(1);
    expect(named(lv.group, 'duck').length).toBeGreaterThan(0);
    const roadPts = l.roads.flat();
    const p = new Vector3();
    for (let t = 0; t < 300; t += 3.7) {
      lv.update(t);
      for (const w of walkers) {
        w.getWorldPosition(p);
        expect(offBoard(p.x, p.z), `${w.name} at ${t}`).toBeGreaterThan(0.8);
      }
      for (const c of named(lv.group, 'cart')) {
        c.getWorldPosition(p);
        const near = Math.min(...roadPts.map(([x, , z]) => Math.hypot(x - p.x, z - p.z)));
        expect(near).toBeLessThan(0.5);
      }
    }
  });

  it('keeps a herd spread out: no two beasts stand on top of each other', () => {
    for (const season of ['spring', 'summer', 'autumn'] as const) {
      const lv = life(season);
      const beasts = ['cow', 'sheep'].flatMap((n) => named(lv.group, n));
      const p = new Vector3();
      const q = new Vector3();
      for (let t = 0; t < 300; t += 2.3) {
        lv.update(t);
        for (let i = 0; i < beasts.length; i++)
          for (let j = i + 1; j < beasts.length; j++) {
            beasts[i]!.getWorldPosition(p);
            beasts[j]!.getWorldPosition(q);
            expect(Math.hypot(p.x - q.x, p.z - q.z), `${season} at ${t}`).toBeGreaterThan(0.55);
          }
      }
    }
  });

  it('has few beasts in winter and no ducks on the ice', () => {
    const w = life('winter');
    expect(named(w.group, 'cow')).toHaveLength(0);
    expect(named(w.group, 'sheep').length).toBeLessThanOrEqual(2);
    expect(named(w.group, 'duck')).toHaveLength(0);
  });

  it('draws the same frame for the same time', () => {
    const snap = (lv: ReturnType<typeof life>): number[] => {
      const out: number[] = [];
      for (const root of [lv.group, lv.air]) {
        root.updateMatrixWorld(true);
        root.traverse((o) => {
          if (o instanceof Mesh && !(o instanceof InstancedMesh)) out.push(...o.matrixWorld.elements);
        });
      }
      return out;
    };
    const a = life('autumn');
    const b = life('autumn');
    a.update(7.5);
    b.update(40);
    b.update(7.5);
    expect(snap(b)).toEqual(snap(a));
  });

  it('still gives a land arena with no place its clouds', () => {
    const lv = buildLife('land_spring', E, { land: bareLand('sward', E) });
    expect(named(lv.air, 'cloud-shadow').length).toBeGreaterThan(0);
  });
});
