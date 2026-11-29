/**
 * Signed distance shapes (spec 0024): the modelling clay of the forge. A shape is a distance
 * function (negative inside) and a bounding box. Shapes combine with smooth unions, subtractions
 * and intersections, so forms melt into each other like sculpted clay. Pure maths, no Three.js.
 */
export type V3 = readonly [number, number, number];
/** Bounds: min x, y, z then max x, y, z. */
export type Box = readonly [number, number, number, number, number, number];

export interface Shape {
  readonly d: (x: number, y: number, z: number) => number;
  readonly box: Box;
}

const hyp = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

/** Smooth minimum: blends two distances over a width k (0 is a hard min). */
export function smin(a: number, b: number, k: number): number {
  if (k <= 0) return a < b ? a : b;
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function grow(b: Box, m: number): Box {
  return [b[0] - m, b[1] - m, b[2] - m, b[3] + m, b[4] + m, b[5] + m];
}

/** Distance from a point to a box (0 inside). */
export function boxDistance(b: Box, x: number, y: number, z: number): number {
  const dx = Math.max(b[0] - x, 0, x - b[3]);
  const dy = Math.max(b[1] - y, 0, y - b[4]);
  const dz = Math.max(b[2] - z, 0, z - b[5]);
  return hyp(dx, dy, dz);
}

// ---- Rotation: a 3x3 matrix, row-major, local to world. ----

export type Mat3 = readonly [number, number, number, number, number, number, number, number, number];

/** Rotation by Euler angles (radians), applied x first, then y, then z. */
export function euler(x: number, y: number, z: number): Mat3 {
  const [cx, sx, cy, sy, cz, sz] = [
    Math.cos(x),
    Math.sin(x),
    Math.cos(y),
    Math.sin(y),
    Math.cos(z),
    Math.sin(z),
  ];
  // Rz * Ry * Rx
  return [
    cz * cy,
    cz * sy * sx - sz * cx,
    cz * sy * cx + sz * sx,
    sz * cy,
    sz * sy * sx + cz * cx,
    sz * sy * cx - cz * sx,
    -sy,
    cy * sx,
    cy * cx,
  ];
}

/** The rotation taking +y onto the direction d. */
export function alignY(d: V3): Mat3 {
  const l = hyp(d[0], d[1], d[2]) || 1;
  const [x, y, z] = [d[0] / l, d[1] / l, d[2] / l];
  if (y < -0.9999) return [1, 0, 0, 0, -1, 0, 0, 0, -1];
  // Rodrigues for the rotation from (0,1,0) to (x,y,z): axis (z, 0, -x), cos = y.
  const k = 1 / (1 + y);
  return [y + z * z * k, x, -x * z * k, -x, y, -z, -x * z * k, z, y + x * x * k];
}

/** Place a local shape at `at`, turned by `rot` (local to world). */
export function place(s: Shape, at: V3, rot?: Mat3): Shape {
  const [ox, oy, oz] = at;
  if (!rot) {
    const b = s.box;
    return {
      d: (x, y, z) => s.d(x - ox, y - oy, z - oz),
      box: [b[0] + ox, b[1] + oy, b[2] + oz, b[3] + ox, b[4] + oy, b[5] + oz],
    };
  }
  const r = rot;
  const b = s.box;
  // World box: the eight local corners, turned and moved.
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < 8; i++) {
    const cx = i & 1 ? b[3] : b[0];
    const cy = i & 2 ? b[4] : b[1];
    const cz = i & 4 ? b[5] : b[2];
    const w = [
      r[0] * cx + r[1] * cy + r[2] * cz,
      r[3] * cx + r[4] * cy + r[5] * cz,
      r[6] * cx + r[7] * cy + r[8] * cz,
    ];
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k] ?? 0, w[k] ?? 0);
      hi[k] = Math.max(hi[k] ?? 0, w[k] ?? 0);
    }
  }
  return {
    // World to local is the transpose.
    d: (x, y, z) => {
      const px = x - ox;
      const py = y - oy;
      const pz = z - oz;
      return s.d(
        r[0] * px + r[3] * py + r[6] * pz,
        r[1] * px + r[4] * py + r[7] * pz,
        r[2] * px + r[5] * py + r[8] * pz,
      );
    },
    box: [
      (lo[0] ?? 0) + ox,
      (lo[1] ?? 0) + oy,
      (lo[2] ?? 0) + oz,
      (hi[0] ?? 0) + ox,
      (hi[1] ?? 0) + oy,
      (hi[2] ?? 0) + oz,
    ],
  };
}

// ---- Primitives, centred on the origin. ----

export function sphere(r: number): Shape {
  return { d: (x, y, z) => hyp(x, y, z) - r, box: [-r, -r, -r, r, r, r] };
}

/** An ellipsoid (a close bound, exact on the axes). */
export function ellipsoid(rx: number, ry: number, rz: number): Shape {
  return {
    d: (x, y, z) => {
      const k0 = hyp(x / rx, y / ry, z / rz);
      const k1 = hyp(x / (rx * rx), y / (ry * ry), z / (rz * rz));
      return k1 === 0 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
    },
    box: [-rx, -ry, -rz, rx, ry, rz],
  };
}

/** A box with half sizes and rounded edges of radius r. */
export function roundBox(hx: number, hy: number, hz: number, r = 0): Shape {
  const [ix, iy, iz] = [Math.max(0, hx - r), Math.max(0, hy - r), Math.max(0, hz - r)];
  return {
    d: (x, y, z) => {
      const qx = Math.abs(x) - ix;
      const qy = Math.abs(y) - iy;
      const qz = Math.abs(z) - iz;
      return hyp(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
    },
    box: [-hx, -hy, -hz, hx, hy, hz],
  };
}

/** A cone frustum along y, from y = -h (radius r1) to y = h (radius r2), edges rounded by `round`. */
export function frustum(h: number, r1: number, r2: number, round = 0): Shape {
  const hh = Math.max(1e-5, h - round);
  const a = Math.max(0, r1 - round);
  const b = Math.max(0, r2 - round);
  const k2x = b - a;
  const k2y = 2 * hh;
  const k2l = k2x * k2x + k2y * k2y;
  return {
    d: (x, y, z) => {
      const qx = Math.sqrt(x * x + z * z);
      const qy = y;
      const cax = qx - Math.min(qx, qy < 0 ? a : b);
      const cay = Math.abs(qy) - hh;
      const t = clamp(((-qx + b) * k2x + (hh - qy) * k2y) / k2l, 0, 1);
      const cbx = qx - b + k2x * t;
      const cby = qy - hh + k2y * t;
      const s = cbx < 0 && cay < 0 ? -1 : 1;
      return s * Math.sqrt(Math.min(cax * cax + cay * cay, cbx * cbx + cby * cby)) - round;
    },
    box: [-Math.max(r1, r2), -h, -Math.max(r1, r2), Math.max(r1, r2), h, Math.max(r1, r2)],
  };
}

/** A ring in the xz plane. */
export function torus(R: number, r: number): Shape {
  return {
    d: (x, y, z) => {
      const q = Math.sqrt(x * x + z * z) - R;
      return Math.sqrt(q * q + y * y) - r;
    },
    box: [-R - r, -r, -R - r, R + r, r, R + r],
  };
}

/** A limb: a capsule from a (radius ra) to b (radius rb), in world space. */
export function capsule(a: V3, b: V3, ra: number, rb: number): Shape {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const bb = bx * bx + by * by + bz * bz || 1e-9;
  const r = Math.max(ra, rb);
  return {
    d: (x, y, z) => {
      const px = x - a[0];
      const py = y - a[1];
      const pz = z - a[2];
      const t = clamp((px * bx + py * by + pz * bz) / bb, 0, 1);
      return hyp(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
    },
    box: [
      Math.min(a[0], b[0]) - r,
      Math.min(a[1], b[1]) - r,
      Math.min(a[2], b[2]) - r,
      Math.max(a[0], b[0]) + r,
      Math.max(a[1], b[1]) + r,
      Math.max(a[2], b[2]) + r,
    ],
  };
}

/** Everything on the positive side of a plane through `at` with normal n (bounded by `box`). */
export function halfSpace(at: V3, n: V3, box: Box): Shape {
  const l = hyp(n[0], n[1], n[2]) || 1;
  const [nx, ny, nz] = [n[0] / l, n[1] / l, n[2] / l];
  return { d: (x, y, z) => -((x - at[0]) * nx + (y - at[1]) * ny + (z - at[2]) * nz), box };
}

// ---- Combinations. ----

export function union(k: number, ...shapes: readonly Shape[]): Shape {
  const first = shapes[0];
  if (!first) return { d: () => 1e9, box: [0, 0, 0, 0, 0, 0] };
  if (shapes.length === 1) return first;
  let box = first.box;
  for (const s of shapes) {
    const b = s.box;
    box = [
      Math.min(box[0], b[0]),
      Math.min(box[1], b[1]),
      Math.min(box[2], b[2]),
      Math.max(box[3], b[3]),
      Math.max(box[4], b[4]),
      Math.max(box[5], b[5]),
    ];
  }
  return {
    d: (x, y, z) => {
      let d = 1e9;
      for (const s of shapes) {
        if (boxDistance(s.box, x, y, z) > d + k) continue;
        d = d >= 1e9 ? s.d(x, y, z) : smin(d, s.d(x, y, z), k);
      }
      return d;
    },
    box: grow(box, k * 0.25),
  };
}

/** `a` with `b` carved out of it, the cut's edge rounded over k. */
export function subtract(a: Shape, b: Shape, k = 0): Shape {
  return {
    d: (x, y, z) => {
      const da = a.d(x, y, z);
      if (boxDistance(b.box, x, y, z) > Math.abs(da) + k) return da;
      return -smin(-da, b.d(x, y, z), k);
    },
    box: a.box,
  };
}

/** Where `a` and `b` overlap. */
export function intersect(a: Shape, b: Shape, k = 0): Shape {
  const ab = a.box;
  const bb = b.box;
  return {
    d: (x, y, z) => -smin(-a.d(x, y, z), -b.d(x, y, z), k),
    box: [
      Math.max(ab[0], bb[0]),
      Math.max(ab[1], bb[1]),
      Math.max(ab[2], bb[2]),
      Math.min(ab[3], bb[3]),
      Math.min(ab[4], bb[4]),
      Math.min(ab[5], bb[5]),
    ],
  };
}

/** A hollow skin of thickness t around a shape's surface. */
export function shell(s: Shape, t: number): Shape {
  return { d: (x, y, z) => Math.abs(s.d(x, y, z)) - t, box: grow(s.box, t) };
}

/** A shape stretched along its local axes (distance scaled by the smallest stretch: a bound). */
export function stretch(s: Shape, sx: number, sy: number, sz: number): Shape {
  const m = Math.min(sx, sy, sz);
  const b = s.box;
  return {
    d: (x, y, z) => s.d(x / sx, y / sy, z / sz) * m,
    box: [b[0] * sx, b[1] * sy, b[2] * sz, b[3] * sx, b[4] * sy, b[5] * sz],
  };
}
