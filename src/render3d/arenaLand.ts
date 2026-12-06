/**
 * The map land around the board (spec 0072): the fields, trees, houses, mill, grass, river and roads near
 * a fight's place on the act map, laid around the board on the same side as on the map, in its season.
 * Code shapes only (no models), so a new place builds in a few milliseconds.
 */
import {
  BoxGeometry,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { hash, landHeight, type GroundKind } from './arenaGround';
import type { LandSeason, LandSpot, LandThing } from './landSpot';

type Ground = Exclude<GroundKind, 'flagstone'>;

/** Each season's colours: fields (base, furrow), trees, roof, grass, water, road. */
interface SeasonLook {
  readonly fields: readonly (readonly [string, string])[];
  readonly trees: readonly string[] | 'pine';
  readonly roof: string;
  readonly tuft: string;
  readonly water: string;
  readonly road: string;
  readonly hedge: boolean;
}

/** The map's own colours (`mapScenery.ts` LOOKS), a touch deeper for the 3D light. */
const LOOKS: Record<LandSeason, SeasonLook> = {
  spring: {
    fields: [
      ['#a9c97e', '#93b866'],
      ['#c4d894', '#afc87c'],
      ['#9a7650', '#83613e'],
    ],
    trees: ['#6fa04c', '#5f8f42', '#eab4c4', '#f0cdd8', '#82b25a'],
    roof: '#a0442c',
    tuft: '#5f8f3a',
    water: '#5a9cbc',
    road: '#b89a70',
    hedge: false,
  },
  summer: {
    fields: [
      ['#e0bf62', '#c49a40'],
      ['#9fb86e', '#87a258'],
      ['#ad8452', '#926a3c'],
    ],
    trees: ['#4a763c', '#578446', '#3c6634'],
    roof: '#a0442c',
    tuft: '#5f7f3a',
    water: '#5f98b2',
    road: '#c4a878',
    hedge: false,
  },
  autumn: {
    fields: [
      ['#d6b462', '#c09444'],
      ['#aca25e', '#958c4a'],
      ['#8c6036', '#734c2a'],
    ],
    trees: ['#c8642a', '#d9902e', '#a8402a', '#b8a040', '#8f5a2a'],
    roof: '#8a3a24',
    tuft: '#8a6a2a',
    water: '#55899e',
    road: '#a07e56',
    hedge: false,
  },
  winter: {
    fields: [
      ['#f2f6f9', '#dde5ec'],
      ['#ecf1f5', '#cbd5de'],
      ['#fbfcfd', '#e4eaf0'],
    ],
    trees: 'pine',
    roof: '#eef3f6',
    tuft: '#9aa8b0',
    water: '#b8d2de',
    road: '#cfd6dc',
    hedge: true,
  },
};

const mats = new Map<string, MeshStandardMaterial>();
/** One material per colour and finish, shared by every land arena. */
function mat(color: string, roughness = 0.92, metalness = 0): MeshStandardMaterial {
  const k = `${color}/${roughness}/${metalness}`;
  let m = mats.get(k);
  if (!m) {
    m = new MeshStandardMaterial({ color, roughness, metalness });
    mats.set(k, m);
  }
  return m;
}

const BOX = new BoxGeometry(1, 1, 1);
const CONE = new ConeGeometry(1, 1, 8);
const TRUNK = new CylinderGeometry(0.1, 0.14, 1, 7);
const BALL = new SphereGeometry(1, 10, 8);
const ROOF = (() => {
  // A prism: a ridge along x over a 1 × 1 base.
  const g = new CylinderGeometry(0.5, 0.5, 1, 3, 1);
  g.rotateZ(Math.PI / 2);
  g.rotateX(Math.PI / 2 + Math.PI / 6);
  return g;
})();
const BLADE = new ConeGeometry(0.035, 1, 4);
const WHEEL = new TorusGeometry(0.55, 0.07, 6, 16);

/** True where a point is on the board or within `m` of its edge. */
const onBoard = (x: number, z: number, E: number, m: number): boolean =>
  Math.abs(x) < E + m && Math.abs(z) < E + m;
/** The strip in front of the board the camera looks across: nothing tall stands there. */
const inFront = (x: number, z: number, E: number): boolean => z > E - 1.5 && Math.abs(x) < E + 4;

/**
 * Lays the spot's land into `group`. `E` is the board's half extent; `ground` the land it stands on, so
 * every piece sits on the land's height.
 */
export function layLand(group: Group, spot: LandSpot, ground: Ground, E: number): void {
  const L = LOOKS[spot.season];
  const y = (x: number, z: number): number => landHeight(ground, x, z, E);
  const add = (
    geo: BufferGeometry,
    m: MeshStandardMaterial,
    x: number,
    yy: number,
    z: number,
    cast = true,
  ): Mesh => {
    const mesh = new Mesh(geo, m);
    mesh.position.set(x, yy, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Water and roads first: flat ribbons cut where they would reach the board.
  if (spot.river) {
    const w = Math.max(1.4, spot.river.width);
    const water = spot.river.frozen ? mat(L.water, 0.3, 0.05) : mat(L.water, 0.12, 0.2);
    // The bench row stands on dry land: the river steps aside around it.
    // A strip of grass between the bench and the bank.
    const clear = (w + 0.5) / 2 + 0.8;
    const pts = offBench(spot.river.pts, E, clear);
    for (const run of cut(pts, E, w / 2 + 0.5, (p) => offBench(p, E, clear))) {
      const bank = ribbon(
        run,
        w + 0.5,
        (x, z) => y(x, z) + 0.012,
        mat(spot.river.frozen ? '#8fa8b8' : '#6b5a3e'),
      );
      const flow = ribbon(run, w, (x, z) => y(x, z) + 0.03, water);
      for (const m of [bank, flow]) {
        (m.userData as { river?: boolean }).river = true;
        group.add(m);
      }
    }
  }
  for (const road of spot.roads)
    for (const run of cut(road, E, 0.1))
      group.add(ribbon(run, 0.9, (x, z) => y(x, z) + 0.02, mat(L.road, 0.98)));

  spot.things.forEach((t, i) => {
    const r = (k: number): number => hash(Math.round(t.x * 10), Math.round(t.z * 10), k);
    if (t.kind === 'field') field(t, i);
    else if (t.kind === 'tuft') tuft(t.x, t.z, r);
    else if (inFront(t.x, t.z, E) || onBoard(t.x, t.z, E, t.kind === 'mill' ? 2.2 : 1.5)) return;
    else if (t.kind === 'tree') {
      // A map tree stands for a few: a small knot of them around its point.
      const n = 2 + Math.floor(r(1) * 2);
      for (let k = 0; k < n; k++) {
        const a = r(10 + k) * Math.PI * 2;
        const d = k === 0 ? 0 : 0.6 + r(20 + k) * 0.6;
        const x = t.x + Math.cos(a) * d;
        const z = t.z + Math.sin(a) * d;
        // A crown spreads about a cell: keep its trunk that far off the board.
        if (inFront(x, z, E) || onBoard(x, z, E, 1.4)) continue;
        tree(x, z, 1.9 + r(30 + k) * 1.1, r(40 + k));
      }
    } else if (t.kind === 'house') house(t.x, t.z, 1, r(2), false);
    else house(t.x, t.z, 1.6, r(2), true);
  });

  function field(t: LandThing, i: number): void {
    let w = t.w ?? 3.5;
    let d = t.d ?? 2.4;
    const turn = (-(t.ang ?? 0) * Math.PI) / 180;
    // Pushed out along its direction until no part of it covers the board (shrunk if that is not enough).
    let x = t.x;
    let z = t.z;
    const len = Math.hypot(x, z) || 1;
    for (let k = 0; k < 40 && covers(x, z, w, d, turn, E); k++) {
      x += (t.x / len) * 0.25;
      z += (t.z / len) * 0.25;
      if (k > 20) {
        w *= 0.95;
        d *= 0.95;
      }
    }
    const [base, furrow] = L.fields[Math.floor(hash(i, Math.round(t.x), 5) * L.fields.length)] ??
      L.fields[0] ?? ['#aaa', '#999'];
    const g = new Group();
    g.position.set(x, y(x, z) + 0.02 + (i % 5) * 0.004, z);
    g.rotation.y = turn;
    const slab = new Mesh(BOX, mat(base, 0.97));
    slab.scale.set(w, 0.05, d);
    slab.receiveShadow = true;
    g.add(slab);
    // Furrows: thin ridges across the field.
    for (let f = -d / 2 + 0.25; f < d / 2 - 0.1; f += 0.32) {
      const ridge = new Mesh(BOX, mat(furrow, 0.97));
      ridge.scale.set(w - 0.15, 0.03, 0.09);
      ridge.position.set(0, 0.035, f);
      ridge.receiveShadow = true;
      g.add(ridge);
    }
    if (L.hedge) {
      // Winter: a hedgerow of dark shrubs with snow on top, as on the map.
      const shrub = mat('#4f5e4a');
      const snow = mat('#f6f9fb', 0.8);
      const edge: [number, number][] = [];
      for (let s = -w / 2; s <= w / 2; s += 0.45) edge.push([s, -d / 2], [s, d / 2]);
      for (let s = -d / 2 + 0.45; s < d / 2; s += 0.45) edge.push([-w / 2, s], [w / 2, s]);
      for (const [ex, ez] of edge) {
        const b = new Mesh(BALL, shrub);
        b.scale.set(0.2, 0.16, 0.2);
        b.position.set(ex, 0.12, ez);
        b.castShadow = true;
        g.add(b);
        const c = new Mesh(BALL, snow);
        c.scale.set(0.16, 0.08, 0.16);
        c.position.set(ex, 0.25, ez);
        g.add(c);
      }
    }
    group.add(g);
  }

  function tree(x: number, z: number, h: number, pick: number): void {
    const base = y(x, z);
    if (L.trees === 'pine') {
      add(TRUNK, mat('#4a3626'), x, base + 0.25 * h, z).scale.set(1, 0.5 * h, 1);
      for (let k = 0; k < 3; k++) {
        const r = (0.62 - k * 0.15) * h * 0.55;
        add(CONE, mat(k % 2 ? '#2e4537' : '#3d5a48'), x, base + (0.6 + k * 0.42) * h, z).scale.set(
          r,
          0.75 * h * 0.55,
          r,
        );
        add(CONE, mat('#f6f9fb', 0.8), x, base + (0.72 + k * 0.42) * h, z).scale.set(
          r * 0.55,
          0.32 * h * 0.55,
          r * 0.55,
        );
      }
      return;
    }
    const colors = L.trees;
    const c = colors[Math.floor(pick * colors.length)] ?? colors[0] ?? '#4f7c40';
    add(TRUNK, mat('#5a3d1e'), x, base + 0.3 * h, z).scale.set(1, 0.6 * h, 1);
    add(BALL, mat(c), x, base + 0.78 * h, z).scale.set(0.42 * h, 0.38 * h, 0.42 * h);
    add(BALL, mat(c), x + 0.18 * h, base + 0.62 * h, z + 0.1 * h).scale.setScalar(0.26 * h);
  }

  function house(x: number, z: number, s: number, turn: number, mill: boolean): void {
    const base = y(x, z);
    const g = new Group();
    g.position.set(x, base, z);
    // Faces the board, give or take.
    g.rotation.y = Math.atan2(x, z) + (turn - 0.5) * 0.6;
    const part = (geo: BufferGeometry, m: MeshStandardMaterial, px: number, py: number, pz: number): Mesh => {
      const mesh = new Mesh(geo, m);
      mesh.position.set(px, py, pz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
      return mesh;
    };
    part(BOX, mat(mill ? '#d8c8a4' : '#efe2c2'), 0, 0.45 * s, 0).scale.set(1.5 * s, 0.9 * s, 1.1 * s);
    part(
      ROOF,
      mat(mill && spot.season !== 'winter' ? '#7a4f2a' : L.roof),
      0,
      0.9 * s + 0.28 * s,
      0,
    ).scale.set(1.65 * s, 0.62 * s, 1.3 * s);
    part(BOX, mat('#4a3521'), 0, 0.25 * s, 0.56 * s).scale.set(0.3 * s, 0.5 * s, 0.03);
    part(BOX, mat('#6b4a2a'), 0.45 * s, 1.35 * s, -0.2 * s).scale.set(0.18 * s, 0.5 * s, 0.18 * s);
    if (mill) {
      const wheel = part(WHEEL, mat('#5a3d1e'), 0.95 * s, 0.55 * s, 0);
      wheel.rotation.y = Math.PI / 2;
      for (let k = 0; k < 4; k++) {
        const spoke = part(BOX, mat('#5a3d1e'), 0.95 * s, 0.55 * s, 0);
        spoke.scale.set(0.05, 1.05, 0.06);
        spoke.rotation.x = (k * Math.PI) / 4;
      }
    }
    group.add(g);
  }

  function tuft(x: number, z: number, r: (k: number) => number): void {
    if (onBoard(x, z, E, 0.3)) return;
    const base = y(x, z);
    const m = mat(L.tuft);
    for (let k = 0; k < 6; k++) {
      const b = add(BLADE, m, x + (r(50 + k) - 0.5) * 0.4, base + 0.12, z + (r(60 + k) - 0.5) * 0.4, false);
      b.scale.set(1, 0.25 + r(70 + k) * 0.15, 1);
      b.rotation.set((r(80 + k) - 0.5) * 0.6, 0, (r(90 + k) - 0.5) * 0.6);
    }
  }
}

/**
 * The bench row in front of the board (BattleView3D's `BENCH_Z`, one cell deep, the board's width):
 * its far edge, and how far it reaches to each side.
 */
export const benchZone = (E: number): { near: number; far: number; side: number } => ({
  near: E + 0.75,
  far: E + 1.75,
  side: E + 0.5,
});

/**
 * A line kept `m` clear of the bench: each point inside moves out to the nearest free edge (in front of
 * the bench, or past either end of it), so the line bends around the bench rather than under it.
 */
export function offBench(
  pts: readonly (readonly [number, number])[],
  E: number,
  m: number,
): [number, number][] {
  const b = benchZone(E);
  const front = b.far + m;
  const side = b.side + m;
  return pts.map(([x, z]) => {
    if (Math.abs(x) >= side || z <= b.near - m || z >= front) return [x, z];
    const toFront = front - z;
    const toSide = side - Math.abs(x);
    return toFront <= toSide ? [x, front] : [Math.sign(x || 1) * side, z];
  });
}

/** Whether a field (centre, size, turn) covers the board or its edge. */
function covers(x: number, z: number, w: number, d: number, turn: number, E: number): boolean {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 4; j++) {
      const u = (i / 4 - 0.5) * w;
      const v = (j / 4 - 0.5) * d;
      // three.js turns about y: x' = u cos + v sin, z' = -u sin + v cos.
      if (onBoard(x + u * c + v * s, z - u * s + v * c, E, 0.35)) return true;
    }
  return false;
}

/** A line cut into the runs that keep `m` clear of the board. */
function cut(
  src: readonly (readonly [number, number])[],
  E: number,
  m: number,
  keep: (pts: [number, number][]) => [number, number][] = (p) => p,
): [number, number][][] {
  const out: [number, number][][] = [];
  let run: [number, number][] = [];
  // Points closer together give a cleaner cut at the board's edge.
  const fine: [number, number][] = [];
  // Rounded first (two passes of corner cutting): the map's lines bend at each sample.
  let line: (readonly [number, number])[] = [...src];
  for (let k = 0; k < 2 && line.length > 2; k++) {
    const next: [number, number][] = [[line[0]?.[0] ?? 0, line[0]?.[1] ?? 0]];
    for (let i = 0; i < line.length - 1; i++) {
      const p = line[i] as readonly [number, number];
      const q = line[i + 1] as readonly [number, number];
      next.push(
        [p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25],
        [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75],
      );
    }
    const z = line[line.length - 1] as readonly [number, number];
    next.push([z[0], z[1]]);
    line = next;
  }
  const pts = line;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i] as readonly [number, number];
    const b = pts[i + 1];
    fine.push([a[0], a[1]]);
    if (!b) break;
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4);
    for (let k = 1; k < n; k++) fine.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  // After rounding and filling in: a kept-out zone (the bench) is checked on every point, corners too.
  for (const p of keep(fine)) {
    if (onBoard(p[0], p[1], E, m)) {
      if (run.length >= 2) out.push(run);
      run = [];
    } else run.push(p);
  }
  if (run.length >= 2) out.push(run);
  return out;
}

/** A flat strip of width `w` along a line, following the land's height. */
function ribbon(
  pts: readonly (readonly [number, number])[],
  w: number,
  at: (x: number, z: number) => number,
  m: MeshStandardMaterial,
): Mesh {
  const pos: number[] = [];
  const idx: number[] = [];
  pts.forEach((p, i) => {
    const prev = pts[Math.max(0, i - 1)] as readonly [number, number];
    const next = pts[Math.min(pts.length - 1, i + 1)] as readonly [number, number];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const l = Math.hypot(dx, dz) || 1;
    const nx = (-dz / l) * (w / 2);
    const nz = (dx / l) * (w / 2);
    pos.push(p[0] + nx, at(p[0] + nx, p[1] + nz), p[1] + nz, p[0] - nx, at(p[0] - nx, p[1] - nz), p[1] - nz);
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // Wound so the face looks up.
  const mesh = new Mesh(geo, m);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}
