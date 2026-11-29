/**
 * The baker (spec 0024): meshes each group of clay and paints the result. Every vertex takes the
 * colour of the part it lies on (softly blended where parts meet, painted details on top), is
 * darkened where the form closes around it (ambient occlusion read from the distance field, so
 * creases, armpits and the underside of the chin shade themselves), and follows the bones of the
 * parts near it, blended by distance so joints bend smoothly. Pure maths.
 */
import { BONES, type Bone } from './rig';
import { fieldOf, meshParts } from './mesher';
import type { Model, Part } from './model';
import { boxDistance } from './sdf';

export interface Baked {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  /** Linear RGB. */
  readonly colors: Float32Array;
  readonly skinIndex: Uint16Array;
  readonly skinWeight: Float32Array;
  /** Triangles: first the cloth, skin and wood ones, then the metal ones. */
  readonly indices: Uint32Array;
  /** Index count of the non-metal triangles (the metal ones follow). */
  readonly matte: number;
}

/** How dark the deepest creases go, and how far the occlusion looks (metres). */
export const FORGE_AO = { floor: 0.42, reach: 0.045, strength: 5.5 } as const;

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

const BONE_INDEX = new Map<Bone, number>(BONES.map((b, i) => [b, i]));

export function bake(model: Model): Baked {
  // Occlusion reads the whole figure: a head shades the neck, an arm the ribs.
  const fields = model.groups.map((g) => fieldOf(g.parts));
  const scene = (x: number, y: number, z: number): number => {
    let d = 1e9;
    for (const f of fields) d = Math.min(d, f(x, y, z));
    return d;
  };
  const P: number[] = [];
  const N: number[] = [];
  const C: number[] = [];
  const SI: number[] = [];
  const SW: number[] = [];
  const matte: number[] = [];
  const metal: number[] = [];
  for (const g of model.groups) {
    const mesh = meshParts(g.parts, g.h);
    const base = P.length / 3;
    const solid = g.parts.filter((p) => !p.carve);
    const count = mesh.positions.length / 3;
    const isMetal = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      const x = mesh.positions[i * 3] ?? 0;
      const y = mesh.positions[i * 3 + 1] ?? 0;
      const z = mesh.positions[i * 3 + 2] ?? 0;
      const nx = mesh.normals[i * 3] ?? 0;
      const ny = mesh.normals[i * 3 + 1] ?? 1;
      const nz = mesh.normals[i * 3 + 2] ?? 0;
      // Distances to the parts near this point.
      let dmin = Infinity;
      const near: { p: Part; d: number }[] = [];
      for (const p of solid) {
        if (boxDistance(p.shape.box, x, y, z) > Math.min(dmin, 1) + 0.04) continue;
        const d = p.shape.d(x, y, z);
        near.push({ p, d });
        if (d < dmin) dmin = d;
      }
      // Colour: the nearest part, blended a little with any that touch it, then its paint.
      const blend = g.h * 0.9;
      let r = 0;
      let gg = 0;
      let b = 0;
      let wsum = 0;
      let top: Part | null = null;
      for (const { p, d } of near) {
        if (d === dmin) top = p;
        const w = Math.max(0, 1 - (d - dmin) / blend);
        if (w <= 0) continue;
        let col = rgb(p.color);
        for (const paint of p.paint ?? []) {
          const pd = paint.shape.d(x, y, z);
          const t = Math.max(0, Math.min(1, 0.5 - pd / (g.h * 0.8)));
          if (t > 0) {
            const pc = rgb(paint.color);
            col = [
              col[0] + (pc[0] - col[0]) * t,
              col[1] + (pc[1] - col[1]) * t,
              col[2] + (pc[2] - col[2]) * t,
            ];
          }
        }
        r += col[0] * w;
        gg += col[1] * w;
        b += col[2] * w;
        wsum += w;
      }
      if (wsum > 0) {
        r /= wsum;
        gg /= wsum;
        b /= wsum;
      }
      // Ambient occlusion: how much clay lies just outside the surface along its normal.
      let occ = 0;
      for (let s = 1; s <= 4; s++) {
        const step = (FORGE_AO.reach * s) / 4;
        occ += (step - Math.min(step, scene(x + nx * step, y + ny * step, z + nz * step))) / 2 ** s;
      }
      const ao = Math.max(FORGE_AO.floor, 1 - occ * FORGE_AO.strength);
      // A soft painted top light: forms read as rounded even in flat light.
      const sky = 0.9 + 0.1 * ny;
      C.push(r * ao * sky, gg * ao * sky, b * ao * sky);
      P.push(x, y, z);
      N.push(nx, ny, nz);
      isMetal[i] = top?.metal ? 1 : 0;
      // Bones: every near part's bones, weighted by how close the part is.
      const weights = new Map<number, number>();
      for (const { p, d } of near) {
        if (d > dmin + 0.03) continue;
        const w = Math.exp(-(d - dmin) / 0.009);
        const follow = typeof p.follow === 'string' ? [[p.follow, 1] as const] : p.follow(x, y, z);
        for (const [bone, bw] of follow) {
          const idx = BONE_INDEX.get(bone) ?? 0;
          weights.set(idx, (weights.get(idx) ?? 0) + w * bw);
        }
      }
      const best = [...weights].sort((a, c) => c[1] - a[1]).slice(0, 4);
      const total = best.reduce((s, [, w]) => s + w, 0) || 1;
      for (let k = 0; k < 4; k++) {
        const e = best[k];
        SI.push(e ? e[0] : 0);
        SW.push(e ? e[1] / total : 0);
      }
    }
    for (let t = 0; t < mesh.indices.length; t += 3) {
      const a = mesh.indices[t] ?? 0;
      const b2 = mesh.indices[t + 1] ?? 0;
      const c = mesh.indices[t + 2] ?? 0;
      const into = (isMetal[a] ?? 0) + (isMetal[b2] ?? 0) + (isMetal[c] ?? 0) >= 2 ? metal : matte;
      into.push(a + base, b2 + base, c + base);
    }
  }
  return {
    positions: new Float32Array(P),
    normals: new Float32Array(N),
    colors: new Float32Array(C),
    skinIndex: new Uint16Array(SI),
    skinWeight: new Float32Array(SW),
    indices: new Uint32Array([...matte, ...metal]),
    matte: matte.length,
  };
}
