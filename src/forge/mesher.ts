/**
 * The mesher (spec 0024): turns a distance field into a closed, smooth triangle mesh with surface
 * nets. The field is sampled on a grid; each grid cell the surface passes through gets one vertex
 * (the mean of its edge crossings), each grid edge the surface crosses gets a quad joining the four
 * cells around it. Vertices are then pulled onto the true surface and take the field's gradient as
 * their normal, so the mesh shades smooth. Pure maths, no Three.js.
 */
import { boxDistance, smin, type Box, type Shape } from './sdf';

/** A part of the clay: its shape and how softly it melts into the parts before it. */
export interface Clay {
  readonly shape: Shape;
  /** Blend width with everything added before it (0 is a hard seam). */
  readonly k: number;
  /** Carve this shape out of what came before, instead of adding it. */
  readonly carve?: boolean;
}

/** Combine a part's distance into the running field. */
function combine(cur: number, d: number, p: Clay): number {
  if (p.carve) return cur >= 1e9 ? cur : -smin(-cur, d, p.k);
  return cur >= 1e9 ? d : smin(cur, d, p.k);
}

export interface Mesh {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly indices: Uint32Array;
}

/** The scene's distance at a point: every part, smoothly united in order. */
export function fieldOf(parts: readonly Clay[]): (x: number, y: number, z: number) => number {
  return (x, y, z) => {
    let d = 1e9;
    for (const p of parts) {
      if (boxDistance(p.shape.box, x, y, z) > Math.abs(d) + p.k) continue;
      d = combine(d, p.shape.d(x, y, z), p);
    }
    return d;
  };
}

/** The union of the parts' boxes. */
export function boundsOf(parts: readonly Clay[]): Box {
  let b: Box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const p of parts) {
    if (p.carve) continue;
    const s = p.shape.box;
    b = [
      Math.min(b[0], s[0]),
      Math.min(b[1], s[1]),
      Math.min(b[2], s[2]),
      Math.max(b[3], s[3]),
      Math.max(b[4], s[4]),
      Math.max(b[5], s[5]),
    ];
  }
  return b;
}

const CORNERS = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [1, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [0, 1, 1],
  [1, 1, 1],
] as const;
const EDGES = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
] as const;

/**
 * Mesh the parts at grid spacing h. Each part writes its distance only into the grid points near
 * it, so the cost follows the parts' size, not the whole volume.
 */
export function meshParts(parts: readonly Clay[], h: number): Mesh {
  const field = fieldOf(parts);
  const b = boundsOf(parts);
  const pad = 2 * h;
  const ox = b[0] - pad;
  const oy = b[1] - pad;
  const oz = b[2] - pad;
  const nx = Math.ceil((b[3] - b[0] + 2 * pad) / h) + 1;
  const ny = Math.ceil((b[4] - b[1] + 2 * pad) / h) + 1;
  const nz = Math.ceil((b[5] - b[2] + 2 * pad) / h) + 1;
  const far = 1e9;
  const f = new Float32Array(nx * ny * nz).fill(far);
  const at = (i: number, j: number, k: number): number => i + nx * (j + ny * k);
  // Sample: each part over its own box (grown by its blend and a cell).
  // Each part samples out to the widest blend in the group, so later parts' fillets see it.
  const reach = parts.reduce((m, p) => Math.max(m, p.k), 0);
  for (const p of parts) {
    const s = p.shape.box;
    const m = Math.max(p.k, reach) + h;
    const i0 = Math.max(0, Math.floor((s[0] - m - ox) / h));
    const j0 = Math.max(0, Math.floor((s[1] - m - oy) / h));
    const k0 = Math.max(0, Math.floor((s[2] - m - oz) / h));
    const i1 = Math.min(nx - 1, Math.ceil((s[3] + m - ox) / h));
    const j1 = Math.min(ny - 1, Math.ceil((s[4] + m - oy) / h));
    const k1 = Math.min(nz - 1, Math.ceil((s[5] + m - oz) / h));
    for (let k = k0; k <= k1; k++)
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const n = at(i, j, k);
          f[n] = combine(f[n] ?? far, p.shape.d(ox + i * h, oy + j * h, oz + k * h), p);
        }
  }
  // One vertex per cell the surface crosses.
  const cx = nx - 1;
  const cy = ny - 1;
  const cz = nz - 1;
  const cell = new Int32Array(cx * cy * cz).fill(-1);
  const cat = (i: number, j: number, k: number): number => i + cx * (j + cy * k);
  const pos: number[] = [];
  const v = new Float64Array(8);
  for (let k = 0; k < cz; k++)
    for (let j = 0; j < cy; j++)
      for (let i = 0; i < cx; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          const o = CORNERS[c] ?? [0, 0, 0];
          const val = f[at(i + o[0], j + o[1], k + o[2])] ?? far;
          v[c] = val;
          if (val < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let count = 0;
        for (const [a, bb] of EDGES) {
          const va = v[a] ?? 0;
          const vb = v[bb] ?? 0;
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          const ca = CORNERS[a] ?? [0, 0, 0];
          const cb = CORNERS[bb] ?? [0, 0, 0];
          sx += ca[0] + (cb[0] - ca[0]) * t;
          sy += ca[1] + (cb[1] - ca[1]) * t;
          sz += ca[2] + (cb[2] - ca[2]) * t;
          count++;
        }
        cell[cat(i, j, k)] = pos.length / 3;
        pos.push(ox + (i + sx / count) * h, oy + (j + sy / count) * h, oz + (k + sz / count) * h);
      }
  // A quad for each grid edge the surface crosses, joining the four cells around it.
  const tris: number[] = [];
  const quad = (a: number, b2: number, c: number, d: number, flip: boolean): void => {
    if (a < 0 || b2 < 0 || c < 0 || d < 0) return;
    if (flip) tris.push(a, d, c, a, c, b2);
    else tris.push(a, b2, c, a, c, d);
  };
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const v0 = f[at(i, j, k)] ?? far;
        const in0 = v0 < 0;
        if (i < cx && j > 0 && k > 0 && j < ny - 1 && k < nz - 1) {
          const v1 = f[at(i + 1, j, k)] ?? far;
          if (in0 !== v1 < 0)
            quad(
              cell[cat(i, j - 1, k - 1)] ?? -1,
              cell[cat(i, j, k - 1)] ?? -1,
              cell[cat(i, j, k)] ?? -1,
              cell[cat(i, j - 1, k)] ?? -1,
              in0,
            );
        }
        if (j < cy && i > 0 && k > 0 && i < nx - 1 && k < nz - 1) {
          const v1 = f[at(i, j + 1, k)] ?? far;
          if (in0 !== v1 < 0)
            quad(
              cell[cat(i - 1, j, k - 1)] ?? -1,
              cell[cat(i - 1, j, k)] ?? -1,
              cell[cat(i, j, k)] ?? -1,
              cell[cat(i, j, k - 1)] ?? -1,
              in0,
            );
        }
        if (k < cz && i > 0 && j > 0 && i < nx - 1 && j < ny - 1) {
          const v1 = f[at(i, j, k + 1)] ?? far;
          if (in0 !== v1 < 0)
            quad(
              cell[cat(i - 1, j - 1, k)] ?? -1,
              cell[cat(i, j - 1, k)] ?? -1,
              cell[cat(i, j, k)] ?? -1,
              cell[cat(i - 1, j, k)] ?? -1,
              in0,
            );
        }
      }
  // Pull each vertex onto the surface; its normal is the field's gradient there.
  const count = pos.length / 3;
  const positions = new Float32Array(pos);
  const normals = new Float32Array(count * 3);
  const e = h * 0.35;
  for (let n = 0; n < count; n++) {
    let x = positions[n * 3] ?? 0;
    let y = positions[n * 3 + 1] ?? 0;
    let z = positions[n * 3 + 2] ?? 0;
    let gx = 0;
    let gy = 0;
    let gz = 0;
    for (let step = 0; step < 2; step++) {
      gx = field(x + e, y, z) - field(x - e, y, z);
      gy = field(x, y + e, z) - field(x, y - e, z);
      gz = field(x, y, z + e) - field(x, y, z - e);
      const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
      gx /= l;
      gy /= l;
      gz /= l;
      const d = field(x, y, z);
      // Only small corrections: a vertex never leaves its cell.
      const move = Math.max(-h * 0.5, Math.min(h * 0.5, d));
      x -= gx * move;
      y -= gy * move;
      z -= gz * move;
    }
    positions[n * 3] = x;
    positions[n * 3 + 1] = y;
    positions[n * 3 + 2] = z;
    normals[n * 3] = gx;
    normals[n * 3 + 1] = gy;
    normals[n * 3 + 2] = gz;
  }
  // Wind every triangle outward (its face normal along the field's gradient).
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] ?? 0;
    const b2 = tris[t + 1] ?? 0;
    const c = tris[t + 2] ?? 0;
    const ax = positions[a * 3] ?? 0;
    const ay = positions[a * 3 + 1] ?? 0;
    const az = positions[a * 3 + 2] ?? 0;
    const ux = (positions[b2 * 3] ?? 0) - ax;
    const uy = (positions[b2 * 3 + 1] ?? 0) - ay;
    const uz = (positions[b2 * 3 + 2] ?? 0) - az;
    const wx = (positions[c * 3] ?? 0) - ax;
    const wy = (positions[c * 3 + 1] ?? 0) - ay;
    const wz = (positions[c * 3 + 2] ?? 0) - az;
    const fx = uy * wz - uz * wy;
    const fy = uz * wx - ux * wz;
    const fz = ux * wy - uy * wx;
    const mx = (normals[a * 3] ?? 0) + (normals[b2 * 3] ?? 0) + (normals[c * 3] ?? 0);
    const my = (normals[a * 3 + 1] ?? 0) + (normals[b2 * 3 + 1] ?? 0) + (normals[c * 3 + 1] ?? 0);
    const mz = (normals[a * 3 + 2] ?? 0) + (normals[b2 * 3 + 2] ?? 0) + (normals[c * 3 + 2] ?? 0);
    if (fx * mx + fy * my + fz * mz < 0) {
      tris[t + 1] = c;
      tris[t + 2] = b2;
    }
  }
  return { positions, normals, indices: new Uint32Array(tris) };
}
