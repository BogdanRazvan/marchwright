/**
 * Battlefield terrain on the board (spec 0036): water and bridge planks, boulders, forest brush and
 * mud, one cell each, built from simple shapes and tinted slabs. The view inks the group like the arena.
 */
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  type BufferGeometry,
} from 'three';
import { BOARD_H, BOARD_W, terrainAt, type TerrainGrid } from '../core';

/** Top of the board tiles: slabs sit just above them. */
const FLOOR = 0.06;

const mat = (color: string, rough = 0.9, metal = 0): MeshStandardMaterial =>
  new MeshStandardMaterial({ color: new Color(color), roughness: rough, metalness: metal });

/** A small deterministic jitter per cell, so repeated pieces don't look stamped. */
function jitter(x: number, y: number, k: number): number {
  const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

export function buildTerrain(grid: TerrainGrid): Group {
  const group = new Group();
  group.name = 'terrain';
  const m = {
    water: mat('#3e6f96', 0.35, 0.05),
    bank: mat('#2f5878', 0.5),
    plank: mat('#8a6237'),
    plankDark: mat('#6b4a2a'),
    rock: mat('#7c776f'),
    rockDark: mat('#5f5a53'),
    moss: mat('#4f6b3a'),
    leaf: mat('#3f7a3a'),
    leafDark: mat('#2f5f2e'),
    trunk: mat('#5a3e26'),
    mud: mat('#5b4330', 0.95),
    mudWet: mat('#46331f', 0.6),
  };
  const add = (
    geo: BufferGeometry,
    material: MeshStandardMaterial,
    x: number,
    y: number,
    z: number,
    cast = true,
  ): Mesh => {
    const mesh = new Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const slab = new BoxGeometry(0.98, 0.04, 0.98);

  for (let gy = 0; gy < BOARD_H; gy++)
    for (let gx = 0; gx < BOARD_W; gx++) {
      const kind = terrainAt(grid, gx, gy);
      if (kind === 'open') continue;
      const x = gx - (BOARD_W - 1) / 2;
      const z = gy - (BOARD_H - 1) / 2;
      switch (kind) {
        case 'river':
        case 'bridge': {
          add(slab, m.water, x, FLOOR + 0.01, z, false);
          // Darker banks where the water meets dry ground, across the river's flow.
          for (const dz of [-1, 1]) {
            const k = terrainAt(grid, gx, gy + dz);
            if (k !== 'river' && k !== 'bridge')
              add(new BoxGeometry(0.98, 0.05, 0.08), m.bank, x, FLOOR + 0.015, z + dz * 0.46, false);
          }
          if (kind === 'bridge') {
            // Planks laid along the crossing, on two beams.
            for (const bx of [-0.36, 0.36])
              add(new BoxGeometry(0.08, 0.06, 1), m.plankDark, x + bx, FLOOR + 0.05, z);
            for (let i = 0; i < 5; i++)
              add(
                new BoxGeometry(0.86, 0.04, 0.17),
                i % 2 ? m.plank : m.plankDark,
                x,
                FLOOR + 0.1,
                z - 0.4 + i * 0.2,
              );
          }
          break;
        }
        case 'rock': {
          const big = add(new DodecahedronGeometry(0.36, 0), m.rock, x, FLOOR + 0.24, z);
          big.scale.set(1, 0.75 + jitter(gx, gy, 1) * 0.25, 0.9);
          big.rotation.set(jitter(gx, gy, 2), jitter(gx, gy, 3) * Math.PI, 0);
          const small = add(new DodecahedronGeometry(0.17, 0), m.rockDark, x + 0.24, FLOOR + 0.1, z + 0.2);
          small.rotation.y = jitter(gx, gy, 4) * Math.PI;
          add(new BoxGeometry(0.3, 0.02, 0.24), m.moss, x - 0.18, FLOOR + 0.02, z + 0.25, false);
          break;
        }
        case 'forest': {
          add(slab, m.moss, x, FLOOR + 0.005, z, false);
          // Brush at the cell's corners, so a unit standing in it stays readable.
          for (const [cx, cz] of [
            [-0.33, -0.33],
            [0.33, -0.3],
            [-0.3, 0.33],
            [0.34, 0.32],
          ] as const) {
            const h = 0.32 + jitter(gx + cx, gy + cz, 5) * 0.2;
            add(new CylinderGeometry(0.03, 0.04, h * 0.4, 5), m.trunk, x + cx, FLOOR + h * 0.2, z + cz);
            add(
              new ConeGeometry(0.15, h, 6),
              jitter(gx, gy + cx, 6) > 0.5 ? m.leaf : m.leafDark,
              x + cx,
              FLOOR + h * 0.4 + h / 2,
              z + cz,
            );
          }
          break;
        }
        case 'mud': {
          add(slab, m.mud, x, FLOOR + 0.005, z, false);
          for (let i = 0; i < 3; i++) {
            const puddle = add(
              new CylinderGeometry(0.1 + jitter(gx, gy, i) * 0.08, 0.1, 0.01, 10),
              m.mudWet,
              x + (jitter(gx, gy, i + 7) - 0.5) * 0.6,
              FLOOR + 0.03,
              z + (jitter(gx, gy, i + 9) - 0.5) * 0.6,
              false,
            );
            puddle.scale.z = 0.7;
          }
          break;
        }
      }
    }
  return group;
}

/** Free a terrain group built by `buildTerrain`. */
export function disposeTerrain(group: Group): void {
  group.removeFromParent();
  const mats = new Set<MeshStandardMaterial>();
  group.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    (o.geometry as BufferGeometry).dispose();
    mats.add(o.material as MeshStandardMaterial);
  });
  for (const x of mats) x.dispose();
}
