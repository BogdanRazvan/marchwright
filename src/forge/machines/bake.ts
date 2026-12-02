/**
 * The machine baker (spec 0047). Each bone's parts are meshed on their own, one piece per bone and
 * grid, never smoothly joined with another bone's (the mesher's smooth union would weld the stone to
 * the cup): the scene hangs each piece, unskinned, on its bone. Bending parts (strings, slings) are
 * meshed alone too and carry two bone weights that run along their segment. Every vertex is painted
 * like the forge's people: its part's colour and paint, ambient occlusion read from the whole machine,
 * a soft top light. Pure maths.
 */
import { FORGE_AO } from '../bake';
import { fieldOf, meshParts } from '../mesher';
import { boxDistance, type V3 } from '../sdf';
import { MACHINE_GRID, type MachineModel, type MachinePart } from './types';

export interface MachinePiece {
  /** The bone a rigid piece hangs on, or null for a bending piece. */
  readonly bone: string | null;
  /** The two bones a bending piece blends between. */
  readonly bend: readonly [string, string] | null;
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  /** Linear RGB. */
  readonly colors: Float32Array;
  /** Triangles: first the wood, rope and cloth ones, then the iron ones. */
  readonly indices: Uint32Array;
  /** Index count of the non-metal triangles. */
  readonly matte: number;
  /** For a bending piece: the weight on its first bone per vertex (the second takes the rest). */
  readonly weights: Float32Array | null;
}

const linear = (c: number): number => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const rgbCache = new Map<string, readonly [number, number, number]>();
function rgb(hex: string): readonly [number, number, number] {
  let c = rgbCache.get(hex);
  if (!c) {
    const n = parseInt(hex.replace('#', ''), 16);
    c = [linear(((n >> 16) & 255) / 255), linear(((n >> 8) & 255) / 255), linear((n & 255) / 255)];
    rgbCache.set(hex, c);
  }
  return c;
}

/** Weight on the first bone of a bend, at a point: 1 at `a`, 0 at `b`, linear between. */
export function bendWeight(a: V3, b: V3, p: V3): number {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9;
  const t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / dd;
  return 1 - Math.max(0, Math.min(1, t));
}

/** The groups a model meshes as: rigid parts by (bone, grid), each bending part alone. */
export function piecesOf(model: MachineModel): { key: string; parts: MachinePart[] }[] {
  const groups = new Map<string, MachinePart[]>();
  let bends = 0;
  for (const p of model.parts) {
    const key = 'bone' in p.follow ? `${p.follow.bone}:${p.grid}` : `bend${bends++}`;
    const list = groups.get(key) ?? [];
    list.push(p);
    groups.set(key, list);
  }
  return [...groups].map(([key, parts]) => ({ key, parts }));
}

function bakePiece(
  parts: readonly MachinePart[],
  scene: (x: number, y: number, z: number) => number,
): MachinePiece | null {
  const first = parts[0];
  if (!first) return null;
  const h = MACHINE_GRID[first.grid];
  const mesh = meshParts(parts, h);
  const count = mesh.positions.length / 3;
  if (count === 0) return null;
  const solid = parts.filter((p) => !p.carve);
  const C = new Float32Array(count * 3);
  const isMetal = new Uint8Array(count);
  const weights = 'bend' in first.follow ? new Float32Array(count) : null;
  for (let i = 0; i < count; i++) {
    const x = mesh.positions[i * 3] ?? 0;
    const y = mesh.positions[i * 3 + 1] ?? 0;
    const z = mesh.positions[i * 3 + 2] ?? 0;
    const nx = mesh.normals[i * 3] ?? 0;
    const ny = mesh.normals[i * 3 + 1] ?? 1;
    const nz = mesh.normals[i * 3 + 2] ?? 0;
    let dmin = Infinity;
    const near: { p: MachinePart; d: number }[] = [];
    for (const p of solid) {
      if (boxDistance(p.shape.box, x, y, z) > Math.min(dmin, 1) + 0.04) continue;
      const d = p.shape.d(x, y, z);
      near.push({ p, d });
      if (d < dmin) dmin = d;
    }
    // Colour: the nearest part, blended a little with any that touch it, then its paint.
    const blend = h * 0.9;
    let r = 0;
    let g = 0;
    let b = 0;
    let wsum = 0;
    let top: MachinePart | null = null;
    for (const { p, d } of near) {
      if (d === dmin) top = p;
      const w = Math.max(0, 1 - (d - dmin) / blend);
      if (w <= 0) continue;
      let col = rgb(p.color);
      for (const paint of p.paint ?? []) {
        const t = Math.max(0, Math.min(1, 0.5 - paint.shape.d(x, y, z) / (h * 0.8)));
        if (t > 0) {
          const pc = rgb(paint.color);
          col = [col[0] + (pc[0] - col[0]) * t, col[1] + (pc[1] - col[1]) * t, col[2] + (pc[2] - col[2]) * t];
        }
      }
      r += col[0] * w;
      g += col[1] * w;
      b += col[2] * w;
      wsum += w;
    }
    if (wsum > 0) {
      r /= wsum;
      g /= wsum;
      b /= wsum;
    }
    // Ambient occlusion from the whole machine: a beam shades the one under it.
    let occ = 0;
    for (let s = 1; s <= 4; s++) {
      const step = (FORGE_AO.reach * s) / 4;
      occ += (step - Math.min(step, scene(x + nx * step, y + ny * step, z + nz * step))) / 2 ** s;
    }
    const ao = Math.max(FORGE_AO.floor, 1 - occ * FORGE_AO.strength);
    const sky = 0.9 + 0.1 * ny;
    C[i * 3] = r * ao * sky;
    C[i * 3 + 1] = g * ao * sky;
    C[i * 3 + 2] = b * ao * sky;
    isMetal[i] = top?.metal ? 1 : 0;
    if (weights && 'bend' in first.follow) weights[i] = bendWeight(first.follow.a, first.follow.b, [x, y, z]);
  }
  const matte: number[] = [];
  const metal: number[] = [];
  for (let t = 0; t < mesh.indices.length; t += 3) {
    const a = mesh.indices[t] ?? 0;
    const b2 = mesh.indices[t + 1] ?? 0;
    const c = mesh.indices[t + 2] ?? 0;
    const into = (isMetal[a] ?? 0) + (isMetal[b2] ?? 0) + (isMetal[c] ?? 0) >= 2 ? metal : matte;
    into.push(a, b2, c);
  }
  return {
    bone: 'bone' in first.follow ? first.follow.bone : null,
    bend: 'bend' in first.follow ? first.follow.bend : null,
    positions: mesh.positions,
    normals: mesh.normals,
    colors: C,
    indices: new Uint32Array([...matte, ...metal]),
    matte: matte.length,
    weights,
  };
}

/** Bake a machine: one piece per bone and grid, one per bending part. */
export function bakeMachine(model: MachineModel): MachinePiece[] {
  const scene = fieldOf(model.parts);
  const out: MachinePiece[] = [];
  for (const g of piecesOf(model)) {
    const piece = bakePiece(g.parts, scene);
    if (piece) out.push(piece);
  }
  return out;
}

/** The loaded ammo alone, moved so its own centre sits at the origin: the projectile's mesh. */
export function bakeAmmo(model: MachineModel): MachinePiece {
  const ammo = model.parts.filter((p) => 'bone' in p.follow && p.follow.bone === 'ammo');
  if (ammo.length === 0) throw new Error('machine: no ammo');
  const pieces = bakeMachine({ rig: model.rig, parts: ammo });
  const P: number[] = [];
  const N: number[] = [];
  const C: number[] = [];
  const matte: number[] = [];
  const metal: number[] = [];
  for (const p of pieces) {
    const base = P.length / 3;
    P.push(...p.positions);
    N.push(...p.normals);
    C.push(...p.colors);
    p.indices.forEach((v, i) => (i < p.matte ? matte : metal).push(v + base));
  }
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) {
    const k = i % 3;
    lo[k] = Math.min(lo[k] ?? 0, P[i] ?? 0);
    hi[k] = Math.max(hi[k] ?? 0, P[i] ?? 0);
  }
  for (let i = 0; i < P.length; i++) {
    const k = i % 3;
    P[i] = (P[i] ?? 0) - ((lo[k] ?? 0) + (hi[k] ?? 0)) / 2;
  }
  return {
    bone: 'ammo',
    bend: null,
    positions: new Float32Array(P),
    normals: new Float32Array(N),
    colors: new Float32Array(C),
    indices: new Uint32Array([...matte, ...metal]),
    matte: matte.length,
    weights: null,
  };
}
