/**
 * Arena grounds (2026-12-03): what the board and the land around it are made of. The dungeon keeps
 * KayKit's flagstones; every other theme lays its own board cells and a shaped, vertex coloured
 * terrain (grass, snow, sand, basalt, mud ...), so no two arenas share a floor.
 */
import {
  BoxGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import { BOARD_H, BOARD_W } from '../core';

export type GroundKind =
  | 'flagstone'
  | 'ice'
  | 'grass'
  | 'marble'
  | 'basalt'
  | 'paving'
  | 'earth'
  | 'sandstone'
  | 'dunes'
  | 'bog'
  // The map land's seasons (spec 0072): nearly flat, so the fields and houses sit on it.
  | 'sward'
  | 'meadow'
  | 'stubble'
  | 'snow'
  // A siege's castle (spec 0097): trampled earth before the walls, worn stone on the wall walk.
  | 'rampart'
  // Inside it (spec 0104): the courtyard's packed cobbles, the keep's great hall flags.
  | 'bailey'
  | 'hall';

type RGB = readonly [number, number, number];

/** How a ground looks: the land's colours (low, mid, high), its bumps, and the board cells. */
interface GroundLook {
  readonly land: readonly [RGB, RGB, RGB];
  /** Bump height and feature size of the land; `dunes` adds long, slow swells. */
  readonly amp: number;
  readonly scale: number;
  readonly dunes?: number;
  readonly roughness: number;
  /** Board cells: size (1 = touching), thickness, roughness, how much each cell's shade wanders. */
  readonly cell: number;
  readonly thick: number;
  readonly cellRough: number;
  readonly wander: number;
  /** Cells tilt and sink a little, like old stones. */
  readonly worn?: boolean;
}

export const GROUNDS: Readonly<Record<Exclude<GroundKind, 'flagstone'>, GroundLook>> = {
  ice: {
    land: [
      [0.56, 0.64, 0.78],
      [0.7, 0.77, 0.88],
      [0.84, 0.88, 0.95],
    ],
    amp: 0.35,
    scale: 2.2,
    roughness: 0.85,
    cell: 0.96,
    thick: 0.12,
    cellRough: 0.18,
    wander: 0.05,
  },
  grass: {
    land: [
      [0.2, 0.34, 0.13],
      [0.3, 0.46, 0.18],
      [0.42, 0.55, 0.22],
    ],
    amp: 0.45,
    scale: 2.6,
    roughness: 0.95,
    cell: 1,
    thick: 0.1,
    cellRough: 0.95,
    wander: 0.06,
  },
  marble: {
    land: [
      [0.6, 0.57, 0.52],
      [0.64, 0.61, 0.56],
      [0.67, 0.64, 0.59],
    ],
    amp: 0,
    scale: 3,
    roughness: 0.6,
    cell: 0.97,
    thick: 0.12,
    cellRough: 0.25,
    wander: 0.03,
  },
  basalt: {
    land: [
      [0.08, 0.06, 0.06],
      [0.16, 0.13, 0.12],
      [0.26, 0.2, 0.18],
    ],
    amp: 0.6,
    scale: 1.6,
    roughness: 0.95,
    cell: 0.95,
    thick: 0.16,
    cellRough: 0.85,
    wander: 0.08,
    worn: true,
  },
  paving: {
    land: [
      [0.5, 0.49, 0.47],
      [0.58, 0.57, 0.54],
      [0.66, 0.65, 0.61],
    ],
    amp: 0.04,
    scale: 0.6,
    roughness: 1,
    cell: 0.94,
    thick: 0.12,
    cellRough: 0.8,
    wander: 0.05,
  },
  earth: {
    land: [
      [0.2, 0.2, 0.15],
      [0.3, 0.31, 0.22],
      [0.4, 0.4, 0.28],
    ],
    amp: 0.4,
    scale: 2.2,
    roughness: 0.95,
    cell: 1,
    thick: 0.1,
    cellRough: 0.95,
    wander: 0.1,
  },
  sandstone: {
    land: [
      [0.78, 0.62, 0.4],
      [0.88, 0.74, 0.5],
      [0.96, 0.84, 0.62],
    ],
    amp: 0.35,
    scale: 2.8,
    dunes: 0.9,
    roughness: 0.95,
    cell: 0.93,
    thick: 0.14,
    cellRough: 0.9,
    wander: 0.09,
    worn: true,
  },
  dunes: {
    land: [
      [0.82, 0.5, 0.3],
      [0.9, 0.62, 0.38],
      [0.97, 0.76, 0.5],
    ],
    amp: 0.5,
    scale: 3.5,
    dunes: 1.9,
    roughness: 1,
    cell: 1,
    thick: 0.1,
    cellRough: 1,
    wander: 0.05,
  },
  bog: {
    land: [
      [0.1, 0.12, 0.07],
      [0.18, 0.2, 0.11],
      [0.28, 0.3, 0.16],
    ],
    amp: 0.3,
    scale: 1.8,
    roughness: 0.7,
    cell: 1,
    thick: 0.1,
    cellRough: 0.85,
    wander: 0.1,
  },
  sward: {
    land: [
      [0.33, 0.5, 0.2],
      [0.44, 0.6, 0.27],
      [0.56, 0.68, 0.34],
    ],
    amp: 0.1,
    scale: 2.4,
    roughness: 0.95,
    cell: 1,
    thick: 0.1,
    cellRough: 0.95,
    wander: 0.05,
  },
  meadow: {
    land: [
      [0.45, 0.5, 0.22],
      [0.58, 0.6, 0.3],
      [0.7, 0.66, 0.36],
    ],
    amp: 0.1,
    scale: 2.4,
    roughness: 0.95,
    cell: 1,
    thick: 0.1,
    cellRough: 0.95,
    wander: 0.05,
  },
  stubble: {
    land: [
      [0.5, 0.4, 0.22],
      [0.64, 0.53, 0.3],
      [0.74, 0.64, 0.4],
    ],
    amp: 0.1,
    scale: 2.2,
    roughness: 0.95,
    cell: 1,
    thick: 0.1,
    cellRough: 0.95,
    wander: 0.07,
  },
  snow: {
    land: [
      [0.8, 0.84, 0.88],
      [0.9, 0.93, 0.95],
      [0.97, 0.98, 0.99],
    ],
    amp: 0.1,
    scale: 2.6,
    roughness: 0.9,
    cell: 1,
    thick: 0.1,
    cellRough: 0.85,
    wander: 0.04,
  },
  rampart: {
    land: [
      [0.4, 0.33, 0.24],
      [0.5, 0.42, 0.3],
      [0.6, 0.53, 0.38],
    ],
    amp: 0.12,
    scale: 2.4,
    roughness: 0.95,
    cell: 0.97,
    thick: 0.12,
    cellRough: 0.9,
    wander: 0.06,
    worn: true,
  },
  bailey: {
    land: [
      [0.42, 0.38, 0.32],
      [0.52, 0.48, 0.4],
      [0.6, 0.56, 0.47],
    ],
    amp: 0.03,
    scale: 0.8,
    roughness: 0.95,
    cell: 0.95,
    thick: 0.11,
    cellRough: 0.9,
    wander: 0.08,
    worn: true,
  },
  hall: {
    land: [
      [0.34, 0.3, 0.27],
      [0.4, 0.36, 0.32],
      [0.45, 0.41, 0.36],
    ],
    amp: 0,
    scale: 2,
    roughness: 0.7,
    cell: 0.96,
    thick: 0.12,
    cellRough: 0.55,
    wander: 0.04,
  },
};

/** A deterministic hash in [0, 1). */
export function hash(x: number, y: number, k = 0): number {
  const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

/** Smooth value noise in [0, 1). */
function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

const fbm = (x: number, y: number): number =>
  noise(x, y) * 0.55 + noise(x * 2.1 + 5.3, y * 2.1 - 1.7) * 0.3 + noise(x * 4.3 - 2.1, y * 4.3 + 7.7) * 0.15;

const smooth = (a: number, b: number, t: number): number => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/**
 * The land around the board: one plane, raised into bumps away from the board and coloured from the
 * ground's three shades. `E` is the board's half extent; the land stays flat within a step of it.
 */
/** The land's height at (x, z): flat near the board, rolling beyond (spec 0072 sets props on it). */
export function landHeight(kind: Exclude<GroundKind, 'flagstone'>, x: number, z: number, E: number): number {
  const g = GROUNDS[kind];
  const out = Math.max(Math.abs(x), Math.abs(z)) - E;
  const lift = smooth(3, 6, out);
  const n = fbm(x / g.scale, z / g.scale);
  const dune = g.dunes ? Math.sin(x * 0.35 + z * 0.18 + noise(x * 0.2, z * 0.2) * 3) * 0.5 + 0.5 : 0;
  return -0.12 + (n * g.amp + dune * (g.dunes ?? 0)) * lift;
}

export function buildLand(kind: Exclude<GroundKind, 'flagstone'>, E: number): Mesh {
  const g = GROUNDS[kind];
  const size = 2 * (E + 26);
  const segs = 160;
  const geo = new PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  // Colours are written as on screen (sRGB); vertex colours are linear.
  const [lo, mid, hi] = g.land.map((c) => new Color().setRGB(c[0], c[1], c[2], SRGBColorSpace)) as [
    Color,
    Color,
    Color,
  ];
  const c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // Distance outside the board's square: the land stays flat where the props stand and rolls
    // only beyond them, so pools and stones sit on it.
    const out = Math.max(Math.abs(x), Math.abs(z)) - E;
    const lift = smooth(3, 6, out);
    const n = fbm(x / g.scale, z / g.scale);
    const dune = g.dunes ? Math.sin(x * 0.35 + z * 0.18 + noise(x * 0.2, z * 0.2) * 3) * 0.5 + 0.5 : 0;
    const h = (n * g.amp + dune * (g.dunes ?? 0)) * lift;
    pos.setY(i, -0.12 + h);
    // Colour: the noise picks the shade, finer noise speckles it.
    const t = Math.min(1, Math.max(0, n * 0.8 + hash(Math.round(x * 3), Math.round(z * 3), 3) * 0.25));
    if (t < 0.5) c.copy(lo).lerp(mid, t * 2);
    else c.copy(mid).lerp(hi, (t - 0.5) * 2);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new MeshStandardMaterial({ color: 0xffffff, roughness: g.roughness, metalness: 0 });
  const mesh = new Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  (mesh.userData as { keepColors?: boolean }).keepColors = true;
  return mesh;
}

/**
 * The board's cells in the ground's own material: a slab per cell at the board's height, the
 * checker and the halves from `tint`, each cell's shade wandering a little.
 */
export function buildCells(
  kind: Exclude<GroundKind, 'flagstone'>,
  tint: (x: number, y: number) => readonly [number, number, number],
  /** How far each cell stands above the board (a siege's raised wall walk, spec 0097). */
  raise: (x: number, y: number) => number = () => 0,
): Mesh[] {
  const g = GROUNDS[kind];
  const geo = new BoxGeometry(g.cell, g.thick, g.cell);
  const mat = new MeshStandardMaterial({ color: 0xffffff, roughness: g.cellRough, metalness: 0 });
  const out: Mesh[] = [];
  for (let y = 0; y < BOARD_H; y++)
    for (let x = 0; x < BOARD_W; x++) {
      const m = new Mesh(geo, mat);
      const w = 1 + (hash(x, y, 1) - 0.5) * 2 * g.wander;
      const [r, gg, b] = tint(x, y);
      const sink = g.worn ? hash(x, y, 2) * 0.025 : 0;
      m.position.set(x - (BOARD_W - 1) / 2, 0.06 + raise(x, y) - g.thick / 2 - sink, y - (BOARD_H - 1) / 2);
      if (g.worn)
        m.rotation.set(
          (hash(x, y, 4) - 0.5) * 0.03,
          (hash(x, y, 5) - 0.5) * 0.08,
          (hash(x, y, 6) - 0.5) * 0.03,
        );
      m.castShadow = false;
      m.receiveShadow = true;
      (m.userData as { tint?: Color }).tint = new Color().setRGB(r * w, gg * w, b * w, SRGBColorSpace);
      out.push(m);
    }
  return out;
}
