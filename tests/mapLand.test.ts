import { Box3, Group, Mesh, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { actArena, actNodes, BOARD_H, BOARD_W } from '../src/core';
import { newRun } from '../src/core/run/run';
import { benchZone, FARM_DRY, inRect, layLand, MEADOW, type Rect } from '../src/render3d/arenaLand';
import { landKey } from '../src/render3d/landSpot';
import {
  fightArena,
  LAND_EDGE,
  LAND_REACH,
  placeAt,
  sceneryInput,
  siegeStageOf,
  spotFrom,
  toBoard,
} from '../src/ui/mapLand';
import { drawScenery, pickScene } from '../src/ui/mapScenery';

// Spec 0072: a fight stands on the map land around its place; bosses and elites keep the act's arena.
const ctx = createGameCtx();
const W = 1600;
const H = 900;
const E = Math.max(BOARD_W, BOARD_H) / 2;

function spotsOf(seed: number) {
  const run = newRun(ctx, seed);
  const input = sceneryInput(run.map, run.seed, run.act, W, H);
  const scene = drawScenery(input);
  return { run, input, scene };
}

describe('map land arenas', () => {
  it('keeps the side of the board a map thing stands on, and puts it off the board', () => {
    for (const [dx, dy] of [
      [100, 0],
      [-60, 40],
      [0, -150],
      [31, 31],
    ] as const) {
      const b = toBoard(dx, dy);
      expect(Math.sign(b.x)).toBe(Math.sign(dx));
      expect(Math.sign(b.z)).toBe(Math.sign(dy));
      expect(Math.max(Math.abs(b.x), Math.abs(b.z))).toBeGreaterThan(E + 0.5);
    }
  });

  it('takes exactly the things near the place, in the season of the run', () => {
    for (let seed = 1; seed < 8; seed++) {
      const { run, input, scene } = spotsOf(seed);
      const n = actNodes(run.map).find((x) => x.type === 'battle');
      if (!n) continue;
      const at = placeAt(n, run.map, W, H);
      const spot = spotFrom(scene, input, at);
      expect(spot.season).toBe(pickScene(seed, run.act).season);
      const near = scene.items.filter((it) => Math.hypot(it.x - at.x, it.y - at.y) <= LAND_REACH);
      expect(spot.things.map((t) => t.kind).sort()).toEqual(near.map((t) => t.kind).sort());
      // A road touches every place.
      expect(spot.roads.length).toBeGreaterThan(0);
    }
  });

  it('gives two places different land and the same place the same land', () => {
    const { run, input, scene } = spotsOf(3);
    const keys = actNodes(run.map)
      .filter((n) => n.type !== 'boss')
      .map((n) => landKey(spotFrom(scene, input, placeAt(n, run.map, W, H))));
    expect(new Set(keys).size).toBeGreaterThan(keys.length * 0.8);
    const again = spotsOf(3);
    const n0 = actNodes(run.map)[0];
    if (!n0) throw new Error('no node');
    expect(landKey(spotFrom(again.scene, again.input, placeAt(n0, run.map, W, H)))).toBe(keys[0]);
  });

  it('sends bosses and elites to the act arena, every other fight to its season land', () => {
    const run = newRun(ctx, 11);
    const nodes = actNodes(run.map);
    const boss = nodes.find((n) => n.type === 'boss');
    const battle = nodes.find((n) => n.type === 'battle');
    expect(boss && fightArena(ctx, run, boss.id).theme).toBe(actArena(ctx, run.seed, run.act));
    const elite = nodes.find((n) => n.type === 'elite');
    if (elite) expect(fightArena(ctx, run, elite.id).land).toBeUndefined();
    const f = fightArena(ctx, run, battle?.id);
    expect(f.theme).toBe(`land_${pickScene(run.seed, run.act).season}`);
    expect(f.land?.season).toBe(pickScene(run.seed, run.act).season);
  });

  // covers: spec 0104 AC-5, AC-13, AC-15 (each siege fight shows its own arena).
  it('shows the battle input stage in a fight, the next fight while preparing, and none outside a siege', () => {
    type Phase = Parameters<typeof siegeStageOf>[0];
    const battle = (extra: object) =>
      ({ kind: 'battle', input: { seed: 1, player: [], enemy: [], ...extra } }) as unknown as Phase;
    const prepare = (fight?: number) =>
      ({
        kind: 'prepare',
        ...(fight === undefined
          ? {}
          : { siege: { fight, fights: [{ stage: 'wall' }, { stage: 'courtyard' }, { stage: 'keep' }] } }),
      }) as unknown as Phase;
    expect(siegeStageOf(battle({ siege: { stage: 'keep' } }))).toBe('keep');
    // An old replay's wave is the wall.
    expect(siegeStageOf(battle({ siegeWave: 3 }))).toBe('wall');
    expect(siegeStageOf(battle({}))).toBeUndefined();
    expect(siegeStageOf(prepare(0))).toBe('wall');
    expect(siegeStageOf(prepare())).toBeUndefined();
    expect(siegeStageOf({ kind: 'map' } as unknown as Phase)).toBeUndefined();
  });

  // covers: spec 0097 AC-1 (a siege node storms the castle, in its season's land).
  it('sends a siege node to the castle rampart, in the land around it', () => {
    for (let seed = 1; seed < 30; seed++) {
      const run = newRun(ctx, seed);
      const siege = actNodes(run.map).find((n) => n.type === 'siege');
      if (!siege) continue;
      const f = fightArena(ctx, run, siege.id);
      expect(f.theme).toBe('siege_rampart');
      expect(fightArena(ctx, run, siege.id, 'courtyard').theme).toBe('siege_courtyard');
      expect(fightArena(ctx, run, siege.id, 'keep').theme).toBe('siege_keep');
      expect(f.land?.season).toBe(pickScene(run.seed, run.act).season);
      return;
    }
    throw new Error('no siege node in 30 seeds');
  });

  it('lays nothing on the board and nothing tall in front of it', () => {
    for (let seed = 1; seed < 10; seed++) {
      const { run, input, scene } = spotsOf(seed);
      for (const n of actNodes(run.map).filter((x) => x.type !== 'boss')) {
        const spot = spotFrom(scene, input, placeAt(n, run.map, W, H));
        const g = new Group();
        layLand(g, spot, 'snow', E);
        g.updateMatrixWorld(true);
        g.traverse((o) => {
          if (!(o instanceof Mesh)) return;
          const b = new Box3().setFromObject(o);
          // On the board: any corner above the board's surface (0.06; a long diagonal rail's box is not enough).
          const pos = (o.geometry as BufferGeometry).getAttribute('position');
          const v = new Vector3();
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
            if (Math.abs(v.x) < E && Math.abs(v.z) < E)
              expect(v.y, 'something on the board').toBeLessThan(0.05);
          }
          const c = b.getCenter(o.position.clone());
          if (c.z > E && Math.abs(c.x) < E + 2.5) expect(b.max.y, 'tall in front').toBeLessThan(0.6);
        });
      }
    }
  }, 60000);

  it('never runs the river under the bench, whichever way it comes', () => {
    const b = benchZone(E);
    const rivers: [number, number][][] = [
      // Along the bench, through it, and down the side past its end.
      Array.from({ length: 30 }, (_, i) => [-12 + i * 0.8, E + 1.2] as [number, number]),
      Array.from({ length: 30 }, (_, i) => [-1 + i * 0.05, E + 0.2 + i * 0.4] as [number, number]),
      Array.from({ length: 30 }, (_, i) => [-(E + 1.2), -6 + i * 0.6] as [number, number]),
    ];
    for (const pts of rivers) {
      const g = new Group();
      layLand(
        g,
        { season: 'spring', things: [], roads: [], river: { pts, width: 2.2, frozen: false } },
        'sward',
        E,
      );
      let n = 0;
      g.traverse((o) => {
        if (!(o instanceof Mesh) || !(o.userData as { river?: boolean }).river) return;
        const pos = (o.geometry as BufferGeometry).getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          n++;
          const x = pos.getX(i);
          const z = pos.getZ(i);
          const under = Math.abs(x) < b.side && z > b.near && z < b.far;
          expect(under, `river at ${x.toFixed(2)}, ${z.toFixed(2)}`).toBe(false);
        }
      });
      expect(n).toBeGreaterThan(0);
    }
  });

  it('bridges a road over the river straight across the water, even where it meets it at a slant', () => {
    const g = new Group();
    const river = {
      pts: Array.from({ length: 30 }, (_, i) => [-14 + i, -8] as [number, number]),
      width: 2.2,
      frozen: false,
    };
    const road: [number, number][] = [
      [-13, -13],
      [-8, -10],
      [-4, -6.5],
      [-2, -4.5],
    ];
    layLand(g, { season: 'summer', things: [], roads: [road], river }, 'meadow', E);
    const bridges: Group[] = [];
    g.traverse((o) => {
      if ((o.userData as { bridge?: boolean }).bridge) bridges.push(o as Group);
    });
    expect(bridges).toHaveLength(1);
    const b = bridges[0] as Group;
    // The river runs along x: the bridge runs along z, over the water's middle.
    expect(Math.abs(Math.sin(b.rotation.y))).toBeLessThan(0.05);
    expect(Math.abs(b.position.z + 8)).toBeLessThan(0.2);
  });

  it('takes a road round the bench to the board and finishes it there, never under the bench', () => {
    const b = benchZone(E);
    for (const road of [
      [
        [0, 14],
        [0.5, 8],
        [0, E],
      ],
      [
        [-12, 9],
        [-6, E + 1.2],
        [-2, E],
      ],
      [
        [10, E + 1],
        [E + 2, E + 0.4],
        [E, E - 0.2],
      ],
    ] as [number, number][][]) {
      const g = new Group();
      layLand(g, { season: 'autumn', things: [], roads: [road] }, 'stubble', E);
      let reach = Infinity;
      g.updateMatrixWorld(true);
      g.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        const pos = (o.geometry as BufferGeometry).getAttribute('position');
        const v = new Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          const under = Math.abs(v.x) < b.side && v.z > b.near && v.z < b.far;
          expect(under, `road at ${v.x.toFixed(2)}, ${v.z.toFixed(2)}`).toBe(false);
          reach = Math.min(reach, Math.max(Math.abs(v.x), Math.abs(v.z)) - E);
        }
      });
      // It comes all the way to the board's edge.
      expect(reach).toBeLessThan(0.2);
    }
  });

  it('never lays one field over another', () => {
    let seen = 0;
    for (let seed = 1; seed < 12; seed++) {
      const { run, input, scene } = spotsOf(seed);
      for (const n of actNodes(run.map).filter((x) => x.type !== 'boss')) {
        const g = new Group();
        layLand(g, spotFrom(scene, input, placeAt(n, run.map, W, H)), 'snow', E);
        const fields: Rect[] = [];
        g.traverse((o) => {
          const f = (o.userData as { field?: Rect }).field;
          if (f) fields.push(f);
        });
        seen += fields.length;
        fields.forEach((a, i) =>
          fields.slice(i + 1).forEach((b) => {
            // No corner or middle of one inside the other.
            for (const [f, other] of [
              [a, b],
              [b, a],
            ] as const)
              for (const [u, v] of [
                [0, 0],
                [-0.5, -0.5],
                [0.5, -0.5],
                [-0.5, 0.5],
                [0.5, 0.5],
              ] as const) {
                const c = Math.cos(f.turn);
                const s = Math.sin(f.turn);
                const lx = u * f.w;
                const lz = v * f.d;
                expect(inRect(f.x + lx * c + lz * s, f.z - lx * s + lz * c, other, -0.01)).toBe(false);
              }
          }),
        );
      }
    }
    expect(seen).toBeGreaterThan(20);
  }, 60_000);

  // Spec 0077: the land at battle scale.
  describe('at battle scale', () => {
    /** Distance from a point to a polyline. */
    const distTo = (pts: readonly (readonly [number, number])[], x: number, z: number): number => {
      let best = Infinity;
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1] as readonly [number, number];
        const [bx, bz] = pts[i] as readonly [number, number];
        const dx = bx - ax;
        const dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
      }
      return best;
    };
    const places = (seeds: number) =>
      Array.from({ length: seeds }, (_, i) => spotsOf(i + 1)).flatMap(({ run, input, scene }) =>
        actNodes(run.map)
          .filter((x) => x.type !== 'boss')
          .map((n) => spotFrom(scene, input, placeAt(n, run.map, W, H))),
      );

    it('gathers the houses into one farmstead, well away from the river', () => {
      let withHouses = 0;
      let farms = 0;
      for (const spot of places(4)) {
        if (!spot.things.some((t) => t.kind === 'house')) continue;
        withHouses++;
        const g = new Group();
        layLand(g, spot, 'meadow', E);
        const found: Group[] = [];
        g.traverse((o) => {
          if ((o.userData as { farm?: boolean }).farm) found.push(o as Group);
        });
        expect(found.length).toBeLessThanOrEqual(1);
        const f = found[0];
        if (!f) continue;
        farms++;
        if (spot.river)
          expect(distTo(spot.river.pts, f.position.x, f.position.z)).toBeGreaterThan(
            spot.river.width / 2 + FARM_DRY - 1,
          );
      }
      expect(withHouses).toBeGreaterThan(10);
      expect(farms / withHouses).toBeGreaterThan(0.75);
    }, 60000);

    it('lays the fields at their map size and place, clear of the river meadow', () => {
      let whole = 0;
      let all = 0;
      for (const spot of places(3)) {
        const g = new Group();
        layLand(g, spot, 'meadow', E);
        g.traverse((o) => {
          const f = (o.userData as { field?: Rect }).field;
          if (!f) return;
          all++;
          // Untouched by the board, roads, river or farm, a field is exactly the map's parcel.
          if (
            spot.things.some(
              (t) => t.kind === 'field' && Math.hypot(t.x - f.x, t.z - f.z) < 1e-6 && t.w === f.w,
            )
          )
            whole++;
          if (!spot.river) return;
          const c = Math.cos(f.turn);
          const s = Math.sin(f.turn);
          for (const [u, v] of [
            [-0.5, -0.5],
            [0.5, -0.5],
            [-0.5, 0.5],
            [0.5, 0.5],
          ] as const) {
            const x = f.x + u * f.w * c + v * f.d * s;
            const z = f.z - u * f.w * s + v * f.d * c;
            expect(distTo(spot.river.pts, x, z)).toBeGreaterThan(spot.river.width / 2 + MEADOW - 1);
          }
        });
      }
      expect(all).toBeGreaterThan(20);
      expect(whole / all).toBeGreaterThan(0.5);
    }, 60000);

    it('runs the river on past the ground at both ends', () => {
      let seen = 0;
      for (const spot of places(3)) {
        if (!spot.river) continue;
        seen++;
        for (const [x, z] of [spot.river.pts[0], spot.river.pts[spot.river.pts.length - 1]] as [
          number,
          number,
        ][])
          expect(Math.max(Math.abs(x), Math.abs(z))).toBeGreaterThan(LAND_EDGE);
      }
      expect(seen).toBeGreaterThan(5);
    });

    it('runs every road out past the camera’s view', () => {
      for (const spot of places(3))
        for (const road of spot.roads) {
          const [x, z] = road[0] as readonly [number, number];
          expect(Math.max(Math.abs(x), Math.abs(z))).toBeGreaterThanOrEqual(LAND_EDGE - 0.01);
        }
    });
  });
});
