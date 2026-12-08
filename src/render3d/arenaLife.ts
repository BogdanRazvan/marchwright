/**
 * Arena life (2026-12-03): what moves around a board while it fights. Weather and air (fog banks,
 * snow, embers, smoke, petals, blowing sand, fireflies, dust in light shafts) and creatures
 * (birds, bats, vultures, a grazing deer, crows, rats). Purely for looks: nothing here touches the
 * battle, and every motion is a function of time, so a frame can be drawn at any moment.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import type { ArenaThemeId } from './arenaThemes';
import { AIR_MAX_OPACITY, ATMOSPHERE, windDrift, windSpeed } from './atmosphere';
import { hash } from './arenaGround';
import type { LandLife } from './arenaLand';
import { landLife } from './arenaLandLife';

export interface ArenaLife {
  /** Creatures: lit and outlined like the rest of the scene. */
  readonly group: Group;
  /** Air (fog, snow, embers, petals, sand, light shafts): drawn with the effects, never outlined. */
  readonly air: Group;
  /** Moves everything to time `t` (seconds). */
  update(t: number): void;
}

/** Places the arena hands over: smoke over lava, perches on tombstones. */
export interface LifeSpots {
  readonly smoke?: readonly Vector3[];
  readonly perches?: readonly Vector3[];
  /** Open river water where fish jump (spec 0077). */
  readonly water?: readonly Vector3[];
  /** The land around a land arena (spec 0088): its pastures, grass, trees, roads, river and height. */
  readonly land?: LandLife;
}

type Mover = (t: number) => void;

const TAU = Math.PI * 2;
const wrap = (v: number, lo: number, hi: number): number => {
  const w = hi - lo;
  return lo + ((((v - lo) % w) + w) % w);
};

const solid = (color: string, rough = 0.85): MeshStandardMaterial =>
  new MeshStandardMaterial({ color, roughness: rough, metalness: 0, flatShading: true });
const glow = (color: string, opacity = 1): MeshBasicMaterial =>
  new MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
  });

/** A tileable soft noise texture, white with the noise in alpha: the stuff of fog banks. */
let fogTex: DataTexture | null = null;
function fogTexture(): DataTexture {
  if (fogTex) return fogTex;
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  // Tileable value noise: the lattice wraps at the texture's edge.
  const lattice = (x: number, y: number, p: number): number => hash(((x % p) + p) % p, ((y % p) + p) % p, p);
  const vnoise = (x: number, y: number, p: number): number => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = lattice(xi, yi, p);
    const b = lattice(xi + 1, yi, p);
    const c = lattice(xi, yi + 1, p);
    const d = lattice(xi + 1, yi + 1, p);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N;
      const v = y / N;
      const n =
        vnoise(u * 4, v * 4, 4) * 0.55 + vnoise(u * 8, v * 8, 8) * 0.3 + vnoise(u * 16, v * 16, 16) * 0.15;
      // A soft ramp, no hard edge: the pixel look would turn one into a contour line.
      const k = Math.min(1, Math.max(0, (n - 0.2) * 1.6));
      const a = k * k * (3 - 2 * k);
      const i = (y * N + x) * 4;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = Math.round(a * 255);
    }
  fogTex = new DataTexture(data, N, N);
  fogTex.wrapS = RepeatWrapping;
  fogTex.wrapT = RepeatWrapping;
  fogTex.needsUpdate = true;
  return fogTex;
}

/** A radial mask for the fog sheets: thin over the board, full beyond it (alpha maps read green). */
let clearTex: DataTexture | null = null;
function boardClearing(): DataTexture {
  if (clearTex) return clearTex;
  const N = 64;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      // The sheet is 44 wide; the board's corner sits about 0.26 of the way to its edge.
      const d = Math.hypot(x / (N - 1) - 0.5, y / (N - 1) - 0.5) * 2;
      const k = Math.min(1, Math.max(0, (d - 0.22) / 0.25));
      const v = Math.round((0.3 + 0.7 * k * k * (3 - 2 * k)) * 255);
      const i = (y * N + x) * 4;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  clearTex = new DataTexture(data, N, N);
  clearTex.needsUpdate = true;
  return clearTex;
}

/**
 * Low fog lying over the arena: a few stacked sheets of noise drifting different ways, thinnest
 * on top, so the board stays readable while feet and graves sink into it.
 */
function fogBank(
  g: Group,
  color: string,
  layers: readonly (readonly [height: number, opacity: number])[],
): Mover {
  const sheets: MeshBasicMaterial[] = [];
  const geo = new PlaneGeometry(44, 44);
  layers.forEach(([h, op], k) => {
    const tex = fogTexture().clone();
    tex.needsUpdate = true;
    tex.repeat.set(3 + k, 3 + k);
    const mat = new MeshBasicMaterial({
      color,
      map: tex,
      alphaMap: boardClearing(),
      transparent: true,
      // Kept faint (spec 0070 I): fog must never veil the board or the interface over it.
      opacity: Math.min(AIR_MAX_OPACITY, op * 0.45),
      depthWrite: false,
      side: DoubleSide,
    });
    const m = new Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = h;
    m.renderOrder = 2 + k;
    g.add(m);
    sheets.push(mat);
  });
  return (t) =>
    sheets.forEach((m, k) => {
      const map = m.map;
      if (!map) return;
      const dir = k % 2 === 0 ? 1 : -1;
      map.offset.set(t * 0.006 * (k + 1) * dir, t * 0.004 * (2 - k) + k * 0.31);
    });
}

/** One particle's state: where it started, a seed, and how big it is. */
interface Mote {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly seed: number;
  readonly size: number;
}

/**
 * A cloud of small things in a box (snow, embers, petals, sand, dust, fireflies), drawn in one
 * instanced mesh. `at` gives each one's position at a time; `spin` tumbles it.
 */
function cloud(
  g: Group,
  opts: {
    readonly count: number;
    readonly geo: BufferGeometry;
    readonly mat: Material;
    readonly box: readonly [number, number, number, number, number, number];
    readonly size: readonly [number, number];
    readonly at: (m: Mote, t: number, out: Vector3) => void;
    readonly spin?: number;
    /** Per mote scale over time (blink, puff), 1 when left out. */
    readonly pulse?: (m: Mote, t: number) => number;
  },
): Mover {
  const [x0, x1, y0, y1, z0, z1] = opts.box;
  const motes: Mote[] = [];
  for (let i = 0; i < opts.count; i++)
    motes.push({
      x: x0 + hash(i, 1, 31) * (x1 - x0),
      y: y0 + hash(i, 2, 31) * (y1 - y0),
      z: z0 + hash(i, 3, 31) * (z1 - z0),
      seed: hash(i, 4, 31),
      size: opts.size[0] + hash(i, 5, 31) * (opts.size[1] - opts.size[0]),
    });
  const mesh = new InstancedMesh(opts.geo, opts.mat, opts.count);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  g.add(mesh);
  const o = new Object3D();
  const p = new Vector3();
  return (t) => {
    motes.forEach((m, i) => {
      opts.at(m, t, p);
      o.position.copy(p);
      const s = m.size * (opts.pulse ? opts.pulse(m, t) : 1);
      o.scale.setScalar(Math.max(0.0001, s));
      const sp = opts.spin ?? 0;
      o.rotation.set(t * sp * (0.5 + m.seed), t * sp * 0.7 + m.seed * TAU, t * sp * 0.3 * m.seed);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

/** A flier: a body and two hinged wings; `wing` and `body` set its kind's colours. */
function flier(
  g: Group,
  kind: { body: Material; wing: Material; span: number; len: number },
): { root: Group; left: Object3D; right: Object3D } {
  const root = new Group();
  const body = new Mesh(new SphereGeometry(1, 7, 5), kind.body);
  body.scale.set(kind.len * 0.32, kind.len * 0.3, kind.len);
  root.add(body);
  const wingGeo = new BoxGeometry(kind.span, 0.012, kind.len * 0.9);
  const make = (side: 1 | -1): Object3D => {
    const pivot = new Object3D();
    const w = new Mesh(wingGeo, kind.wing);
    w.position.x = (side * kind.span) / 2;
    pivot.add(w);
    root.add(pivot);
    return pivot;
  };
  const left = make(-1);
  const right = make(1);
  g.add(root);
  return { root, left, right };
}

/**
 * Fliers on loops around the arena: each follows a circle (or a wobbling one for bats), heading
 * along its path, beating its wings at its own rate and gliding between beats when `glide` is set.
 */
function flock(
  g: Group,
  opts: {
    readonly count: number;
    readonly kind: { body: Material; wing: Material; span: number; len: number };
    readonly radius: readonly [number, number];
    readonly height: readonly [number, number];
    readonly speed: number;
    readonly flap: number;
    readonly glide?: boolean;
    readonly erratic?: number;
    readonly centre?: readonly [number, number];
    /** Fly together in a loose line instead of spread around the loop. */
    readonly together?: boolean;
  },
): Mover {
  const birds = Array.from({ length: opts.count }, (_, i) => ({
    ...flier(g, opts.kind),
    r: opts.radius[0] + hash(i, 7, 41) * (opts.radius[1] - opts.radius[0]),
    h: opts.height[0] + hash(i, 8, 41) * (opts.height[1] - opts.height[0]),
    phase: opts.together ? i * 0.09 : (i / opts.count) * TAU + hash(i, 9, 41),
    rate: 0.85 + hash(i, 10, 41) * 0.3,
    dir: opts.together || hash(i, 11, 41) < 0.6 ? 1 : -1,
  }));
  const [cx, cz] = opts.centre ?? [0, 0];
  return (t) => {
    for (const b of birds) {
      const e = opts.erratic ?? 0;
      const a = (b.dir * (t * opts.speed * b.rate)) / Math.max(1, b.r) + b.phase;
      const r = b.r + Math.sin(t * 1.7 * b.rate + b.phase * 3) * e;
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r;
      const y = b.h + Math.sin(t * 2.3 * b.rate + b.phase) * (0.15 + e * 0.4);
      b.root.position.set(x, y, z);
      // Heading along the circle's tangent, banked into the turn.
      const vx = -Math.sin(a) * b.dir;
      const vz = Math.cos(a) * b.dir;
      b.root.rotation.set(0, Math.atan2(vx, vz), -0.35 * b.dir);
      let beat = Math.sin(t * opts.flap * b.rate * TAU + b.phase * 5);
      if (opts.glide) beat = Math.sin(t * 0.6 * b.rate + b.phase) > 0.3 ? beat : 0.15;
      b.right.rotation.z = beat * 0.85;
      b.left.rotation.z = -beat * 0.85;
    }
  };
}

/** A deer at the tree line, grazing: head down, now and then up to look about. */
function deer(g: Group, x: number, z: number, yaw: number, scale: number, y = -0.12): Mover {
  const coat = solid('#8a5a34');
  const pale = solid('#d8c0a0');
  const dark = solid('#3a2618');
  const root = new Group();
  const body = new Mesh(new BoxGeometry(0.28, 0.26, 0.7), coat);
  body.position.y = 0.62;
  root.add(body);
  const tail = new Mesh(new BoxGeometry(0.08, 0.1, 0.06), pale);
  tail.position.set(0, 0.7, -0.37);
  root.add(tail);
  const leg = new CylinderGeometry(0.035, 0.03, 0.5, 5);
  for (const [lx, lz] of [
    [-0.1, 0.27],
    [0.1, 0.27],
    [-0.1, -0.27],
    [0.1, -0.27],
  ] as const) {
    const l = new Mesh(leg, coat);
    l.position.set(lx, 0.25, lz);
    root.add(l);
  }
  // The neck hinges at the shoulder: the head and ears ride on it.
  const neck = new Group();
  neck.position.set(0, 0.7, 0.3);
  const n = new Mesh(new BoxGeometry(0.12, 0.42, 0.13), coat);
  n.position.y = 0.2;
  neck.add(n);
  const head = new Mesh(new BoxGeometry(0.13, 0.13, 0.26), coat);
  head.position.set(0, 0.42, 0.08);
  neck.add(head);
  const nose = new Mesh(new BoxGeometry(0.07, 0.06, 0.05), dark);
  nose.position.set(0, 0.41, 0.22);
  neck.add(nose);
  const ear = new ConeGeometry(0.04, 0.12, 4);
  for (const s of [-1, 1]) {
    const e = new Mesh(ear, coat);
    e.position.set(s * 0.07, 0.53, 0.0);
    e.rotation.z = -s * 0.5;
    neck.add(e);
  }
  root.add(neck);
  root.position.set(x, y, z);
  root.rotation.y = yaw;
  root.scale.setScalar(scale);
  root.traverse((m) => {
    if (m instanceof Mesh) m.castShadow = true;
  });
  g.add(root);
  const seed = hash(x, z, 51) * 10;
  return (t) => {
    // Mostly grazing; every ~9 s the head comes up for a couple of seconds.
    const cycle = (t + seed) % 9;
    const ease = (k: number): number => {
      const c = Math.min(1, Math.max(0, k));
      return c * c * (3 - 2 * c);
    };
    const up = ease((cycle - 6.3) / 0.5) * (1 - ease((cycle - 8.2) / 0.5));
    const graze = 1.9 + Math.sin(t * 3 + seed) * 0.08;
    neck.rotation.x = graze + (-0.15 - graze) * up;
    neck.rotation.y = up * Math.sin(t * 0.8 + seed) * 0.5;
    tail.rotation.x = Math.sin(t * 6 + seed) * 0.3;
  };
}

/** Crows on the graves: they peck, turn about and now and then hop. */
function crows(g: Group, spots: readonly Vector3[]): Mover {
  const black = solid('#1a1a20', 0.6);
  const beakMat = solid('#3a3428', 0.6);
  const birds = spots.map((p, i) => {
    const root = new Group();
    const body = new Mesh(new SphereGeometry(1, 7, 5), black);
    body.scale.set(0.06, 0.06, 0.1);
    body.position.y = 0.07;
    body.rotation.x = -0.4;
    root.add(body);
    const head = new Group();
    head.position.set(0, 0.13, 0.06);
    const skull = new Mesh(new SphereGeometry(0.045, 6, 5), black);
    head.add(skull);
    const beak = new Mesh(new ConeGeometry(0.015, 0.06, 4), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.z = 0.05;
    head.add(beak);
    root.add(head);
    const tailM = new Mesh(new BoxGeometry(0.05, 0.01, 0.08), black);
    tailM.position.set(0, 0.04, -0.12);
    tailM.rotation.x = 0.4;
    root.add(tailM);
    root.position.copy(p);
    root.traverse((m) => {
      if (m instanceof Mesh) m.castShadow = true;
    });
    g.add(root);
    return { root, head, base: p.clone(), seed: hash(i, 3, 61) * 20 };
  });
  return (t) => {
    for (const b of birds) {
      const c = (t + b.seed) % 6;
      // Peck, then look about, then a hop with a turn.
      b.head.rotation.x = c < 2 ? Math.max(0, Math.sin(c * 9)) * 0.9 : 0;
      b.root.rotation.y = Math.floor((t + b.seed) / 6) * 1.3 + b.seed;
      b.root.position.y = b.base.y + (c > 5.4 ? Math.sin(((c - 5.4) / 0.6) * Math.PI) * 0.12 : 0);
    }
  };
}

/**
 * Fish in the river (spec 0077): now and then one leaps out of the water in a short arc, flexing, with a
 * ring of splash where it leaves and where it comes back. Each fish waits its own while between leaps and
 * picks another stretch of water each time.
 */
/** How much bigger than life the fish are drawn, so a leap reads from the battle camera. */
const FISH_SIZE = 2.6;

function fish(g: Group, spots: readonly Vector3[]): Mover {
  const scales = solid('#9fb0b6', 0.4);
  const back = solid('#4f6168', 0.5);
  const fin = solid('#7d8f96', 0.5);
  const ringGeo = new TorusGeometry(1, 0.06, 4, 18);
  const JUMP = 0.75;
  const fishes = Array.from({ length: Math.min(4, spots.length) }, (_, i) => {
    const root = new Group();
    // Big enough to see from the battle camera: about half a cell long, a good salmon.
    root.scale.setScalar(FISH_SIZE);
    const body = new Mesh(new SphereGeometry(1, 8, 6), scales);
    body.scale.set(0.16, 0.055, 0.05);
    root.add(body);
    const top = new Mesh(new SphereGeometry(1, 6, 4), back);
    top.scale.set(0.13, 0.03, 0.035);
    top.position.y = 0.025;
    root.add(top);
    const tail = new Mesh(new ConeGeometry(0.05, 0.09, 4), fin);
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.18;
    root.add(tail);
    root.traverse((m) => {
      if (m instanceof Mesh) m.castShadow = true;
    });
    root.visible = false;
    root.name = 'fish';
    g.add(root);
    const rings = [0, 1].map(() => {
      const m = new MeshBasicMaterial({ color: '#eef6f8', transparent: true, opacity: 0, depthWrite: false });
      const ring = new Mesh(ringGeo, m);
      ring.rotation.x = Math.PI / 2;
      ring.visible = false;
      g.add(ring);
      return { ring, m };
    });
    return { root, tail, rings, period: 7 + hash(i, 5, 71) * 6, seed: hash(i, 9, 73) * 13 };
  });
  /** A splash ring at `p`, `age` seconds old: it spreads and fades in half a second. */
  const splash = (r: { ring: Mesh; m: MeshBasicMaterial }, p: Vector3 | null, age: number): void => {
    const on = p !== null && age >= 0 && age < 0.5;
    r.ring.visible = on;
    if (!on || !p) return;
    r.ring.position.set(p.x, p.y + 0.01, p.z);
    r.ring.scale.setScalar(0.15 + age * 1.1);
    r.m.opacity = 0.7 * (1 - age / 0.5);
  };
  const from = new Vector3();
  const to = new Vector3();
  return (t) => {
    for (const [i, f] of fishes.entries()) {
      const cycle = Math.floor((t + f.seed) / f.period);
      const local = t + f.seed - cycle * f.period;
      const spot = spots[Math.floor(hash(cycle, i, 77) * spots.length)] ?? spots[0];
      if (!spot) continue;
      const heading = hash(cycle, i, 79) * TAU;
      const dx = Math.cos(heading) * 0.8;
      const dz = -Math.sin(heading) * 0.8;
      from.set(spot.x - dx, spot.y, spot.z - dz);
      to.set(spot.x + dx, spot.y, spot.z + dz);
      const s = local / JUMP;
      f.root.visible = s < 1;
      if (s < 1) {
        f.root.position.set(
          from.x + (to.x - from.x) * s,
          spot.y + Math.sin(Math.PI * s) * 0.75,
          from.z + (to.z - from.z) * s,
        );
        f.root.rotation.set(0, heading, Math.cos(Math.PI * s) * 0.9);
        f.tail.rotation.y = Math.sin(local * 30) * 0.5;
      }
      const [r0, r1] = f.rings;
      if (r0) splash(r0, from, local);
      if (r1) splash(r1, to, local - JUMP);
    }
  };
}

/** Rats along the foot of a wall: a dash, a pause to sniff, a dash back. */
function rats(g: Group, z: number, from: number, to: number, count: number): Mover {
  const fur = solid('#5a5048');
  const pink = solid('#c89088');
  const list = Array.from({ length: count }, (_, i) => {
    const root = new Group();
    const body = new Mesh(new SphereGeometry(1, 7, 5), fur);
    body.scale.set(0.05, 0.045, 0.1);
    body.position.y = 0.04;
    root.add(body);
    const nose = new Mesh(new ConeGeometry(0.03, 0.07, 5), fur);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.04, 0.12);
    root.add(nose);
    const tail = new Mesh(new CylinderGeometry(0.006, 0.01, 0.16, 4), pink);
    tail.rotation.x = Math.PI / 2 - 0.2;
    tail.position.set(0, 0.03, -0.17);
    root.add(tail);
    g.add(root);
    return { root, seed: hash(i, 5, 71) * 30, lane: z + (hash(i, 6, 71) - 0.5) * 0.4 };
  });
  return (t) => {
    for (const r of list) {
      // A trip from one end to the other every 7 s: run 2 s, sit 1.5 s, run back.
      const c = (t + r.seed) % 7;
      const run = (k: number): number => k * k * (3 - 2 * k);
      let k: number;
      let back = false;
      if (c < 2) k = run(c / 2);
      else if (c < 3.5) k = 1;
      else if (c < 5.5) {
        k = 1 - run((c - 3.5) / 2);
        back = true;
      } else k = 0;
      const x = from + (to - from) * k;
      const moving = c < 2 || (c > 3.5 && c < 5.5);
      r.root.position.set(x, -0.12 + (moving ? Math.abs(Math.sin(t * 30)) * 0.01 : 0), r.lane);
      const dir = to > from !== back ? 1 : -1;
      r.root.rotation.y = (dir * Math.PI) / 2 + (moving ? 0 : Math.sin(t * 4 + r.seed) * 0.4);
    }
  };
}

/** Shafts of daylight slanting down through high windows, faintly breathing. */
function lightShafts(g: Group, wallZ: number, color: string, strength = 1): Mover {
  const mats: MeshBasicMaterial[] = [];
  for (const x of [-2.6, 0.2, 3]) {
    const mat = glow(color, 0.05);
    mat.side = DoubleSide;
    const m = new Mesh(new PlaneGeometry(0.9, 9), mat);
    m.position.set(x, 3.2, wallZ + 2.6);
    m.rotation.set(-0.55, 0.15, 0.25);
    m.renderOrder = 4;
    g.add(m);
    mats.push(mat);
  }
  return (t) => mats.forEach((m, i) => (m.opacity = (0.045 + Math.sin(t * 0.4 + i * 2) * 0.015) * strength));
}

/** Paper sky lanterns drifting up from beyond the court. */
function skyLanterns(g: Group, E: number): Mover {
  const paper = new MeshBasicMaterial({ color: '#ffb060', fog: false });
  const list = Array.from({ length: 7 }, (_, i) => {
    const m = new Mesh(new CylinderGeometry(0.09, 0.07, 0.16, 6), paper);
    g.add(m);
    return {
      m,
      x: (hash(i, 1, 81) - 0.5) * 2 * (E + 6),
      z: -(E + 3) - hash(i, 2, 81) * 6,
      seed: hash(i, 3, 81) * 40,
    };
  });
  return (t) => {
    for (const l of list) {
      const y = wrap(0.5 + (t + l.seed) * 0.18, 0.5, 9);
      l.m.position.set(l.x + Math.sin(t * 0.3 + l.seed) * 0.6, y, l.z);
    }
  };
}

const flierKinds = {
  bird: () => ({ body: solid('#3a3530'), wing: solid('#4a4238'), span: 0.2, len: 0.12 }),
  bat: () => ({ body: solid('#1c1618'), wing: solid('#2a2024', 0.7), span: 0.22, len: 0.08 }),
  vulture: () => ({ body: solid('#2a2420'), wing: solid('#3a302a'), span: 0.75, len: 0.3 }),
  dove: () => ({ body: solid('#f0ece4'), wing: solid('#e4e0d8'), span: 0.2, len: 0.11 }),
  butterfly: (c: string) => ({ body: solid('#2a2420'), wing: solid(c, 0.6), span: 0.07, len: 0.04 }),
  dragonfly: () => ({ body: solid('#2a6a6a', 0.4), wing: glow('#bfefff', 0.35), span: 0.13, len: 0.07 }),
};

/** The life of one theme. `E` is the board's half extent. */
export function buildLife(theme: ArenaThemeId, E: number, spots: LifeSpots = {}): ArenaLife {
  const g = new Group();
  g.name = 'arena-life';
  const air = new Group();
  air.name = 'arena-air';
  const wallZ = -(E + 1.6);
  const movers: Mover[] = [];
  const wide = E + 8;

  const dust = (color: string, count: number, top: number): void => {
    movers.push(
      cloud(air, {
        count,
        geo: new IcosahedronGeometry(1, 0),
        mat: glow(color, 0.5),
        box: [-E - 2, E + 2, 0.3, top, -E - 2, E + 2],
        size: [0.01, 0.022],
        at: (m, t, p) =>
          p.set(
            m.x + Math.sin(t * 0.15 + m.seed * 9) * 0.6,
            m.y + Math.sin(t * 0.21 + m.seed * 5) * 0.3,
            m.z + Math.cos(t * 0.12 + m.seed * 7) * 0.6,
          ),
      }),
    );
  };

  switch (theme) {
    case 'dungeon': {
      dust('#ffd8a0', 60, 2.4);
      movers.push(rats(g, wallZ + 0.55, -E, E, 2));
      movers.push(
        flock(g, {
          count: 2,
          kind: flierKinds.bat(),
          radius: [1.5, 2.5],
          height: [2.2, 2.8],
          speed: 2.2,
          flap: 7,
          erratic: 0.8,
          centre: [0, wallZ + 2],
        }),
      );
      break;
    }
    case 'frost_hall': {
      // Snow sifting down through the broken roof, and a thin cold mist on the ice.
      movers.push(
        cloud(air, {
          count: 260,
          geo: new IcosahedronGeometry(1, 0),
          mat: new MeshBasicMaterial({ color: '#ffffff', fog: false }),
          box: [-wide, wide, 0, 7, -wide, wide],
          size: [0.03, 0.055],
          // Gusts carry the snow sideways (spec 0070 M).
          at: (m, t, p) =>
            p.set(
              wrap(
                m.x + Math.sin(t * 0.7 + m.seed * 20) * 0.25 + windDrift(t) * (0.5 + m.seed * 0.4),
                -wide,
                wide,
              ),
              wrap(m.y - t * (0.35 + m.seed * 0.25), -0.1, 7),
              m.z + Math.cos(t * 0.5 + m.seed * 13) * 0.25 + t * 0.05,
            ),
        }),
      );
      movers.push(
        fogBank(air, '#dcecff', [
          [0.1, 0.25],
          [0.22, 0.12],
        ]),
      );
      break;
    }
    case 'forest_glade': {
      movers.push(
        flock(g, {
          count: 5,
          kind: flierKinds.bird(),
          radius: [5.5, 6],
          height: [3.4, 3.8],
          speed: 2.4,
          flap: 3.2,
          together: true,
          centre: [0, -2],
        }),
      );
      for (const [c, cx, cz] of [
        ['#f4d03a', -(E + 1.4), 1.2],
        ['#f2f0ea', E + 1.6, -1.4],
        ['#7ab0f0', -(E + 1.2), -(E - 0.6)],
      ] as const)
        movers.push(
          flock(g, {
            count: 1,
            kind: flierKinds.butterfly(c),
            radius: [0.5, 0.9],
            height: [0.35, 0.7],
            speed: 0.5,
            flap: 6,
            erratic: 0.4,
            centre: [cx, cz],
          }),
        );
      movers.push(deer(g, -(E + 1.7), 1.6, 1.9, 1));
      movers.push(deer(g, -(E + 2.3), 2.4, 2.3, 0.7));
      // Pollen drifting in the sunlight.
      dust('#fff6c0', 50, 2.2);
      break;
    }
    case 'land_spring':
    case 'land_summer':
    case 'land_autumn':
    case 'land_winter': {
      // The map land (spec 0072): its birds over the fields (the season's flock), butterflies in the warm months,
      // and fish leaping in the river while it is not frozen (spec 0077). Living land (spec 0088): clouds and
      // their shadows and rain, herds, carts on the roads, rabbits, a fox, deer and ducks.
      const winter = theme === 'land_winter';
      if (spots.land) movers.push(...landLife(theme.slice(5) as 'spring', E, spots.land, g, air, deer));
      if (!winter && spots.water?.length) movers.push(fish(g, spots.water));
      movers.push(
        flock(g, {
          count: theme === 'land_autumn' ? 7 : winter ? 3 : 5,
          kind: flierKinds.bird(),
          radius: [6, 7],
          height: [3.6, 4.2],
          speed: 2.4,
          flap: 3.2,
          together: true,
          centre: [0, -3],
        }),
      );
      if (theme === 'land_spring' || theme === 'land_summer')
        for (const [c, cx, cz] of [
          ['#f4d03a', -(E + 1.4), 1.2],
          ['#f2f0ea', E + 1.6, -1.4],
        ] as const)
          movers.push(
            flock(g, {
              count: 1,
              kind: flierKinds.butterfly(c),
              radius: [0.5, 0.9],
              height: [0.35, 0.7],
              speed: 0.5,
              flap: 6,
              erratic: 0.4,
              centre: [cx, cz],
            }),
          );
      if (winter)
        movers.push(
          cloud(air, {
            count: 220,
            geo: new IcosahedronGeometry(1, 0),
            mat: new MeshBasicMaterial({ color: '#ffffff', fog: false }),
            box: [-wide, wide, 0, 7, -wide, wide],
            size: [0.03, 0.05],
            at: (m, t, p) =>
              p.set(
                wrap(
                  m.x + Math.sin(t * 0.7 + m.seed * 20) * 0.25 + windDrift(t) * (0.5 + m.seed * 0.4),
                  -wide,
                  wide,
                ),
                wrap(m.y - t * (0.3 + m.seed * 0.2), -0.1, 7),
                m.z + Math.cos(t * 0.5 + m.seed * 13) * 0.25,
              ),
          }),
        );
      break;
    }
    // The keep's great hall (spec 0104) breathes like the nave: light, dust, a pair of doves.
    case 'siege_keep':
    case 'cathedral': {
      movers.push(lightShafts(air, wallZ, '#fff0c8'));
      dust('#fff0d0', 90, 3.5);
      movers.push(
        flock(g, {
          count: 2,
          kind: flierKinds.dove(),
          radius: [3, 3.5],
          height: [3.8, 4.2],
          speed: 1.4,
          flap: 4,
          glide: true,
        }),
      );
      break;
    }
    case 'ember_pit': {
      // Embers riding the heat up, and smoke rolling off the lava.
      movers.push(
        cloud(air, {
          count: 120,
          geo: new IcosahedronGeometry(1, 0),
          mat: glow('#ff7a28', 0.95),
          box: [-wide, wide, 0, 5, -wide, wide],
          size: [0.025, 0.05],
          at: (m, t, p) =>
            p.set(
              m.x + Math.sin(t * 1.3 + m.seed * 30) * 0.3,
              wrap(m.y + t * (0.35 + m.seed * 0.4), 0, 5),
              m.z + Math.cos(t * 1.1 + m.seed * 17) * 0.3,
            ),
          pulse: (m, t) => 0.6 + 0.4 * Math.sin(t * 7 + m.seed * 40),
        }),
      );
      const pools = spots.smoke ?? [];
      if (pools.length > 0) {
        const per = 8;
        movers.push(
          cloud(air, {
            count: pools.length * per,
            geo: new IcosahedronGeometry(1, 1),
            mat: new MeshBasicMaterial({
              color: '#6a5a54',
              transparent: true,
              opacity: 0.5,
              depthWrite: false,
            }),
            box: [0, 0, 0, 0, 0, 0],
            size: [0.45, 0.7],
            at: (m, t, p) => {
              const i = Math.floor(m.seed * 1e6) % pools.length;
              const src = pools[i] ?? new Vector3();
              const age = wrap(t * 0.22 + m.seed * 7, 0, 1);
              p.set(
                src.x + Math.sin(age * 3 + m.seed * 9) * 0.3 + age * 0.6,
                0.2 + age * 4,
                src.z - age * 0.4,
              );
            },
            pulse: (m, t) => {
              const age = wrap(t * 0.22 + m.seed * 7, 0, 1);
              return Math.sin(age * Math.PI) * (0.6 + age);
            },
          }),
        );
      }
      break;
    }
    case 'siege_rampart': {
      // A siege (spec 0097): birds wheeling over the keep, crows on the towers, and smoke off a burning tower.
      movers.push(
        flock(g, {
          count: 6,
          kind: flierKinds.bird(),
          radius: [3, 5],
          height: [4.6, 5.4],
          speed: 2.2,
          flap: 3,
          together: true,
          centre: [0, -(E + 3)],
        }),
      );
      movers.push(crows(g, spots.perches ?? []));
      const fires = spots.smoke ?? [];
      if (fires.length > 0)
        movers.push(
          cloud(air, {
            count: fires.length * 10,
            geo: new IcosahedronGeometry(1, 1),
            mat: new MeshBasicMaterial({
              color: '#5e544c',
              transparent: true,
              opacity: 0.45,
              depthWrite: false,
            }),
            box: [0, 0, 0, 0, 0, 0],
            size: [0.35, 0.6],
            at: (m, t, p) => {
              const src = fires[Math.floor(m.seed * 1e6) % fires.length] ?? new Vector3();
              const age = wrap(t * 0.2 + m.seed * 7, 0, 1);
              p.set(
                src.x + Math.sin(age * 3 + m.seed * 9) * 0.3 + age * 0.8,
                src.y + age * 4,
                src.z - age * 0.5,
              );
            },
            pulse: (m, t) => {
              const age = wrap(t * 0.2 + m.seed * 7, 0, 1);
              return Math.sin(age * Math.PI) * (0.6 + age);
            },
          }),
        );
      break;
    }
    case 'siege_courtyard': {
      // Inside the castle (spec 0104): crows on the walls, birds over the keep beyond them.
      movers.push(
        flock(g, {
          count: 5,
          kind: flierKinds.bird(),
          radius: [2.5, 4],
          height: [6, 7],
          speed: 2,
          flap: 3,
          together: true,
          centre: [0, -(E + 3.5)],
        }),
      );
      movers.push(crows(g, spots.perches ?? []));
      break;
    }
    case 'temple_court': {
      movers.push(
        cloud(air, {
          count: 140,
          geo: new PlaneGeometry(1, 0.7),
          mat: new MeshBasicMaterial({ color: '#ff8fb4', side: DoubleSide, fog: false }),
          box: [-wide, wide, 0, 5, -wide, wide],
          size: [0.08, 0.12],
          spin: 2.2,
          at: (m, t, p) =>
            p.set(
              m.x + Math.sin(t * 0.9 + m.seed * 20) * 0.5 + t * 0.12,
              wrap(m.y - t * (0.25 + m.seed * 0.15), -0.05, 5),
              m.z + Math.cos(t * 0.6 + m.seed * 9) * 0.4,
            ),
        }),
      );
      movers.push(skyLanterns(air, E));
      break;
    }
    case 'barrow_field': {
      movers.push(
        fogBank(air, '#b4c4c0', [
          [0.1, 0.4],
          [0.26, 0.24],
          [0.48, 0.12],
        ]),
      );
      movers.push(
        flock(g, {
          count: 5,
          kind: flierKinds.bat(),
          radius: [2.5, 5],
          height: [1.8, 3.2],
          speed: 2.6,
          flap: 8,
          erratic: 1.2,
          centre: [0, -1],
        }),
      );
      movers.push(crows(g, spots.perches ?? []));
      break;
    }
    case 'sunken_ruins': {
      dust('#fff0d0', 50, 2.5);
      movers.push(
        flock(g, {
          count: 2,
          kind: { ...flierKinds.vulture(), span: 0.45, len: 0.18 },
          radius: [6, 7],
          height: [5, 5.6],
          speed: 1.1,
          flap: 2,
          glide: true,
        }),
      );
      break;
    }
    case 'dune_sea': {
      // Sand streaming along the ground in the wind, and vultures waiting overhead.
      movers.push(
        cloud(air, {
          count: 220,
          geo: new BoxGeometry(1, 0.08, 0.08),
          mat: new MeshBasicMaterial({
            color: '#f4d4a0',
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
          }),
          box: [-wide, wide, 0.02, 0.9, -wide, wide],
          size: [0.1, 0.28],
          at: (m, t, p) =>
            p.set(
              wrap(m.x + t * (2.2 + m.seed * 1.6), -wide, wide),
              m.y * (0.6 + 0.4 * Math.sin(t * 2 + m.seed * 20)),
              m.z + Math.sin(t * 0.8 + m.seed * 12) * 0.3,
            ),
        }),
      );
      movers.push(
        flock(g, {
          count: 3,
          kind: flierKinds.vulture(),
          radius: [4.5, 6],
          height: [5.2, 6.2],
          speed: 1.2,
          flap: 1.5,
          glide: true,
          centre: [0, -1],
        }),
      );
      break;
    }
    case 'mire': {
      movers.push(
        fogBank(air, '#a6b496', [
          [0.08, 0.42],
          [0.22, 0.26],
          [0.42, 0.12],
        ]),
      );
      movers.push(
        cloud(air, {
          count: 40,
          geo: new IcosahedronGeometry(1, 0),
          mat: glow('#d8ff70', 1),
          box: [-E - 4, E + 4, 0.3, 1.6, -E - 4, E + 3],
          size: [0.025, 0.04],
          at: (m, t, p) =>
            p.set(
              m.x + Math.sin(t * 0.4 + m.seed * 30) * 0.8,
              m.y + Math.sin(t * 0.9 + m.seed * 11) * 0.25,
              m.z + Math.cos(t * 0.35 + m.seed * 21) * 0.8,
            ),
          pulse: (m, t) => Math.max(0, Math.sin(t * 1.6 + m.seed * 50)),
        }),
      );
      movers.push(
        flock(g, {
          count: 3,
          kind: flierKinds.dragonfly(),
          radius: [1.2, 2],
          height: [0.4, 0.8],
          speed: 1.8,
          flap: 18,
          erratic: 0.6,
          centre: [E + 1.4, 0],
        }),
      );
      break;
    }
  }

  movers.push(...buildAir(theme, E, air, wallZ));

  g.traverse((o) => {
    if (o instanceof Mesh) o.receiveShadow = false;
  });
  const update = (t: number): void => {
    for (const m of movers) m(t);
  };
  update(0);
  return { group: g, air, update };
}

/** A vertical gradient, bright at the bottom and clear at the top: the horizon glow. */
let glowTex: DataTexture | null = null;
function horizonTexture(): DataTexture {
  if (glowTex) return glowTex;
  const W = 4;
  const H = 64;
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    // Row 0 is the bottom: full glow there, fading on an ease out to nothing at the top.
    const a = Math.round(255 * (1 - v) * (1 - v));
    for (let x = 0; x < W; x++) data.set([255, 255, 255, a], (y * W + x) * 4);
  }
  glowTex = new DataTexture(data, W, H);
  glowTex.needsUpdate = true;
  return glowTex;
}

/**
 * The arena's air (spec 0070 I, M): low fog, a horizon glow, light shafts, motes and weather from
 * `ATMOSPHERE`. Fog and glow stay under `AIR_MAX_OPACITY`, so nothing over the board is veiled.
 */
function buildAir(theme: ArenaThemeId, E: number, air: Group, wallZ: number): Mover[] {
  const a = ATMOSPHERE[theme];
  const movers: Mover[] = [];
  const wide = E + 8;
  if (a.fog) {
    // fogBank scales by 0.45 and caps the sheets; these are given as the sheets' final opacity.
    const op = a.fog.opacity / 0.45;
    movers.push(
      fogBank(air, a.fog.color, [
        [0.08, op],
        [0.2, op * 0.6],
      ]),
    );
  }
  {
    const mat = new MeshBasicMaterial({
      color: a.glow.color,
      alphaMap: horizonTexture(),
      transparent: true,
      opacity: Math.min(AIR_MAX_OPACITY, a.glow.opacity),
      blending: AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const m = new Mesh(new PlaneGeometry(70, 9), mat);
    m.position.set(0, 3.2, -(E + 13));
    m.renderOrder = 1;
    air.add(m);
    movers.push(
      (t) => (mat.opacity = Math.min(AIR_MAX_OPACITY, a.glow.opacity * (0.9 + 0.1 * Math.sin(t * 0.3)))),
    );
  }
  // Fainter than the cathedral's own: they cross the board, and the board must stay clear.
  if (a.shafts) movers.push(lightShafts(air, wallZ, a.shafts, 0.4));
  if (a.motes)
    movers.push(
      cloud(air, {
        count: 50,
        geo: new IcosahedronGeometry(1, 0),
        mat: glow(a.motes, 0.45),
        box: [-E - 2, E + 2, 0.3, 2.6, -E - 2, E + 2],
        size: [0.01, 0.02],
        at: (m, t, p) =>
          p.set(
            m.x + Math.sin(t * 0.17 + m.seed * 9) * 0.6,
            m.y + Math.sin(t * 0.23 + m.seed * 5) * 0.3,
            m.z + Math.cos(t * 0.13 + m.seed * 7) * 0.6,
          ),
      }),
    );
  for (const w of a.weather) {
    if (w === 'ash')
      // Grey flakes sinking through the heat, tumbling, pushed along by the gusts.
      movers.push(
        cloud(air, {
          count: 140,
          geo: new PlaneGeometry(1, 0.7),
          mat: new MeshBasicMaterial({
            color: '#8a8580',
            side: DoubleSide,
            transparent: true,
            opacity: 0.8,
            fog: false,
          }),
          box: [-wide, wide, 0, 6, -wide, wide],
          size: [0.025, 0.05],
          spin: 1.6,
          at: (m, t, p) =>
            p.set(
              wrap(
                m.x + windDrift(t) * (0.6 + m.seed * 0.5) + Math.sin(t * 0.9 + m.seed * 30) * 0.3,
                -wide,
                wide,
              ),
              wrap(m.y - t * (0.12 + m.seed * 0.12) + Math.sin(t * 1.4 + m.seed * 11) * 0.08, -0.1, 6),
              m.z + Math.cos(t * 0.6 + m.seed * 17) * 0.3,
            ),
        }),
      );
    if (w === 'leaves')
      // Leaves in two shades, swept across the glade by the gusts, fluttering as they fall.
      for (const [color, n, k] of [
        ['#c8962c', 26, 0],
        ['#8aa83a', 22, 1],
      ] as const)
        movers.push(
          cloud(air, {
            count: n,
            geo: new PlaneGeometry(1, 0.6),
            mat: new MeshBasicMaterial({ color, side: DoubleSide, fog: false }),
            box: [-wide, wide, 0, 5, -E - 3, E + 3],
            size: [0.05, 0.08],
            spin: 2.2 + k * 0.6,
            at: (m, t, p) =>
              p.set(
                wrap(
                  m.x + windDrift(t) * (1.4 + m.seed) + Math.sin(t * 1.1 + m.seed * 20) * 0.4,
                  -wide,
                  wide,
                ),
                wrap(
                  m.y -
                    t * (0.18 + m.seed * 0.1) +
                    Math.sin(t * 2.1 + m.seed * 9) * 0.12 * (1 + windSpeed(t)),
                  0,
                  5,
                ),
                m.z + Math.cos(t * 0.7 + m.seed * 13) * 0.5,
              ),
          }),
        );
    if (w === 'fireflies')
      movers.push(
        cloud(air, {
          count: 36,
          geo: new IcosahedronGeometry(1, 0),
          mat: glow('#e8ff8a', 0.95),
          box: [-E - 3, E + 3, 0.2, 1.6, -E - 3, E + 3],
          size: [0.025, 0.04],
          at: (m, t, p) =>
            p.set(
              m.x + Math.sin(t * 0.4 + m.seed * 31) * 0.9,
              m.y + Math.sin(t * 0.7 + m.seed * 17) * 0.25,
              m.z + Math.cos(t * 0.33 + m.seed * 23) * 0.9,
            ),
          pulse: (m, t) => Math.max(0, Math.sin(t * 1.3 + m.seed * 60)) ** 2,
        }),
      );
  }
  return movers;
}
