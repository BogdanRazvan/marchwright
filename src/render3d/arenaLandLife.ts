/**
 * Living land (spec 0088): what moves in the map land around a land arena's board (spec 0072). Clouds of
 * many sizes drift over, each with a soft shadow sliding over the land and the board, a third of them dark
 * and raining (grey and dry in winter); cattle and sheep graze by the fields, wander and graze again; carts
 * walk the roads and turn at their ends; rabbits hop, a fox trots about, deer stand at the tree line and
 * ducks paddle the open river.
 *
 * Like the rest of the arena's life, every motion is a function of time and every placement comes from
 * `hash`, so the same land draws the same frame at the same time. Nothing here touches the battle. Clouds
 * and their rain fade out wherever, seen from the camera, they would lie over the board or the bench.
 */
import {
  BoxGeometry,
  BufferAttribute,
  type Camera,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash } from './arenaGround';
import type { LandLife, LandPoint } from './arenaLand';

type Mover = (t: number) => void;
type Season = 'spring' | 'summer' | 'autumn' | 'winter';

const TAU = Math.PI * 2;
const clamp01 = (k: number): number => Math.min(1, Math.max(0, k));
const smooth = (k: number): number => {
  const c = clamp01(k);
  return c * c * (3 - 2 * c);
};
const wrap = (v: number, lo: number, hi: number): number => {
  const w = hi - lo;
  return lo + ((((v - lo) % w) + w) % w);
};
/** The shorter turn from angle `a` to `b`, `k` of the way. */
const turnTo = (a: number, b: number, k: number): number => {
  let d = b - a;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return a + d * k;
};

const solid = (color: string, rough = 0.85): MeshStandardMaterial =>
  new MeshStandardMaterial({ color, roughness: rough, metalness: 0, flatShading: true });

/** The board and the bench in front of it as one box (x0, x1, z0, z1): clouds never veil it. */
const boardBox = (E: number): readonly [number, number, number, number] => [-E, E, -E, E + 1.75];
function boxDist(x: number, z: number, E: number): number {
  const [x0, x1, z0, z1] = boardBox(E);
  return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
}

/** The sun's light runs this way (BattleView3D's sun stands at (-3.2, 8.5, 5) over the board's middle). */
const SUN = { x: 3.2 / 8.5, z: -5 / 8.5 };

/** The land's height from a grid laid once (cheap to read each frame), bilinear between its points. */
function heightGrid(h: (x: number, z: number) => number, span: number): (x: number, z: number) => number {
  const step = 0.5;
  const n = Math.ceil((2 * span) / step) + 1;
  const grid = new Float32Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) grid[j * n + i] = h(-span + i * step, -span + j * step);
  return (x, z) => {
    const fx = Math.min(n - 1.001, Math.max(0, (x + span) / step));
    const fz = Math.min(n - 1.001, Math.max(0, (z + span) / step));
    const i = Math.floor(fx);
    const j = Math.floor(fz);
    const u = fx - i;
    const v = fz - j;
    const at = (a: number, b: number): number => grid[b * n + a] ?? 0;
    return (
      at(i, j) * (1 - u) * (1 - v) +
      at(i + 1, j) * u * (1 - v) +
      at(i, j + 1) * (1 - u) * v +
      at(i + 1, j + 1) * u * v
    );
  };
}

/**
 * How much of a thing at `p` (world) may show, seen by `camera`: 0 where its line of sight lands on the
 * board or bench within `r` of it, rising to 1 two cells beyond, and 0 close in front of the camera.
 */
const ray = new Vector3();
const camPos = new Vector3();
function clearOfBoard(camera: Camera, p: Vector3, r: number, E: number): number {
  camPos.setFromMatrixPosition(camera.matrixWorld);
  if ((camera as { isOrthographicCamera?: boolean }).isOrthographicCamera) camera.getWorldDirection(ray);
  else ray.copy(p).sub(camPos).normalize();
  // Close to the camera it would be cut by the near plane into a slice: gone well before that.
  const depth = (p.x - camPos.x) * ray.x + (p.y - camPos.y) * ray.y + (p.z - camPos.z) * ray.z;
  const near = smooth((depth - r - 2) / 5);
  // Looking level or up: it shows against the sky, over nothing.
  if (ray.y > -0.05) return near;
  const k = (p.y - 0.06) / -ray.y;
  const d = boxDist(p.x + ray.x * k, p.z + ray.z * k, E) - r;
  return near * smooth((d - 0.3) / 2);
}

/** A soft lumpy blob, white with the shade in alpha: a cloud's shadow. */
let blobTex: DataTexture | null = null;
function blobTexture(): DataTexture {
  if (blobTex) return blobTex;
  const N = 64;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = (x / (N - 1)) * 2 - 1;
      const v = (y / (N - 1)) * 2 - 1;
      const a = Math.atan2(v, u);
      const lump = 1 + 0.1 * Math.sin(a * 3 + 0.7) + 0.06 * Math.sin(a * 5 + 2.1);
      const d = Math.hypot(u, v) / lump;
      const k = 1 - smooth((d - 0.35) / 0.6);
      const i = (y * N + x) * 4;
      data.set([255, 255, 255, Math.round(k * 255)], i);
    }
  blobTex = new DataTexture(data, N, N);
  blobTex.needsUpdate = true;
  return blobTex;
}

/** A cloud's body: a few flattened puffs in one geometry, shaded pale on top and greyer underneath. */
function cloudGeometry(size: number, seed: number, top: Color, under: Color): BufferGeometry {
  const n = 4 + Math.floor(size * 1.2);
  const puffs: BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const along = (k / (n - 1) - 0.5) * 1.6 * size;
    const r = size * (0.32 + 0.28 * (1 - Math.abs(along) / size) + hash(k, seed, 211) * 0.12);
    const p = new IcosahedronGeometry(r, 1);
    p.scale(1, 0.62, 0.9);
    p.translate(along, (hash(k, seed, 212) - 0.3) * r * 0.4, (hash(k, seed, 213) - 0.5) * size * 0.5);
    puffs.push(p);
  }
  const geo = mergeGeometries(puffs);
  const normal = geo.getAttribute('normal');
  const colors = new Float32Array(normal.count * 3);
  const c = new Color();
  for (let i = 0; i < normal.count; i++) {
    c.copy(under).lerp(top, smooth((normal.getY(i) + 0.6) / 1.4));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return geo;
}

/**
 * Clouds drifting slowly across with the wind, each its own size and height, each with its soft shadow on
 * the land along the sun's light. About one in three is a dark rain cloud with rain streaming down; in
 * winter they stay grey and dry (the snow falls anyway).
 */
function clouds(air: Group, E: number, season: Season, height: (x: number, z: number) => number): Mover {
  const winter = season === 'winter';
  const count = winter ? 6 : 8;
  const W = E + 22;
  // The wind's way, a little across the board.
  const wx = 0.97;
  const wz = 0.24;
  const SEG = 10;
  const list = Array.from({ length: count }, (_, i) => {
    const size = 1.2 + hash(i, 1, 201) * 2.6;
    const dark = i % 3 === 1;
    const rain = dark && !winter;
    const alt = 6.5 + hash(i, 2, 201) * 2.2 + size * 0.35;
    const top = new Color(dark ? (winter ? '#b4b8c0' : '#8e949c') : '#ffffff');
    const under = new Color(dark ? (winter ? '#7c828c' : '#565c66') : '#c4cad4');
    const mat = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92, fog: false });
    const body = new Mesh(cloudGeometry(size, i, top, under), mat);
    body.name = rain ? 'rain-cloud' : 'cloud';
    body.renderOrder = 6;
    body.frustumCulled = false;
    const base = 0.92;
    const here = new Vector3();
    body.onBeforeRender = (_r, _s, camera) => {
      here.setFromMatrixPosition(body.matrixWorld);
      mat.opacity = base * clearOfBoard(camera, here, size * 1.1, E);
    };
    air.add(body);

    // The shadow: a soft blob laid over the land's height, vertex by vertex, as it slides.
    const plane = new PlaneGeometry(1, 1, SEG, SEG);
    plane.rotateX(-Math.PI / 2);
    const local = Float32Array.from(plane.getAttribute('position').array);
    const shadeMat = new MeshBasicMaterial({
      color: '#18202e',
      map: blobTexture(),
      transparent: true,
      opacity: rain ? 0.5 : dark ? 0.44 : 0.36,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const shadow = new Mesh(plane, shadeMat);
    shadow.name = 'cloud-shadow';
    shadow.frustumCulled = false;
    shadow.renderOrder = 1;
    air.add(shadow);

    let rainMover: Mover | null = null;
    if (rain) rainMover = rainUnder(air, body, size, alt, E, i, height);
    return {
      body,
      shadow,
      local,
      size,
      alt,
      rain: rainMover,
      u0: hash(i, 3, 201) * 2 * W - W,
      v: (hash(i, 4, 201) - 0.5) * 32 - 3,
      speed: 0.16 + hash(i, 5, 201) * 0.16,
      yaw: Math.atan2(wz, wx) * -1 + (hash(i, 6, 201) - 0.5) * 0.5,
    };
  });
  return (t) => {
    for (const c of list) {
      const u = wrap(c.u0 + t * c.speed, -W, W);
      const x = u * wx - c.v * wz;
      const z = u * wz + c.v * wx;
      c.body.position.set(x, c.alt + Math.sin(t * 0.2 + c.u0) * 0.08, z);
      c.body.rotation.y = c.yaw;
      // The shadow falls along the sun's light from the cloud's middle, a little bigger than the cloud.
      const sx = x + SUN.x * c.alt;
      const sz = z + SUN.z * c.alt;
      const pos = c.shadow.geometry.getAttribute('position') as BufferAttribute;
      const cy = Math.cos(c.yaw);
      const syw = Math.sin(c.yaw);
      const lx = c.size * 2.6;
      const lz = c.size * 1.5;
      for (let i = 0; i < pos.count; i++) {
        const a = (c.local[i * 3] ?? 0) * lx;
        const b = (c.local[i * 3 + 2] ?? 0) * lz;
        const px = sx + a * cy + b * syw;
        const pz = sz - a * syw + b * cy;
        const onBoard = Math.abs(px) < E - 0.2 && Math.abs(pz) < E - 0.2;
        pos.setXYZ(i, px, height(px, pz) + (onBoard ? 0.04 : 0.14), pz);
      }
      pos.needsUpdate = true;
      c.rain?.(t);
    }
  };
}

/** Rain streaming from under a cloud to the ground; it stops where it would fall in front of the board. */
function rainUnder(
  air: Group,
  body: Mesh,
  size: number,
  alt: number,
  E: number,
  seed: number,
  height: (x: number, z: number) => number,
): Mover {
  const count = Math.round(30 + size * 14);
  const mat = new MeshBasicMaterial({
    color: '#c6d2de',
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    fog: false,
  });
  const mesh = new InstancedMesh(new BoxGeometry(0.025, 0.5, 0.025), mat, count);
  mesh.name = 'rain';
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  air.add(mesh);
  const drops = Array.from({ length: count }, (_, i) => {
    const a = hash(i, seed, 221) * TAU;
    const r = Math.sqrt(hash(i, seed, 222)) * size * 0.75;
    return {
      dx: Math.cos(a) * r,
      dz: Math.sin(a) * r * 0.6,
      phase: hash(i, seed, 223),
      rate: 0.9 + hash(i, seed, 224) * 0.3,
    };
  });
  const mid = new Vector3();
  const foot = new Vector3();
  mesh.onBeforeRender = (_r, _s, camera) => {
    // The rain shows where neither its foot nor its middle lies over the board from the camera.
    mid.set(body.position.x, alt * 0.45, body.position.z);
    foot.set(body.position.x, 0.06, body.position.z);
    mat.opacity =
      0.55 * Math.min(clearOfBoard(camera, mid, size * 0.8, E), clearOfBoard(camera, foot, size * 0.8, E));
  };
  const o = new Object3D();
  return (t) => {
    const cx = body.position.x;
    const cz = body.position.z;
    const cos = Math.cos(body.rotation.y);
    const sin = Math.sin(body.rotation.y);
    drops.forEach((d, i) => {
      const x = cx + d.dx * cos + d.dz * sin;
      const z = cz - d.dx * sin + d.dz * cos;
      const ground = height(x, z);
      const top = alt - 0.4;
      const fall = top - ground;
      const y = top - wrap(d.phase * fall + t * 7 * d.rate, 0, fall);
      // A slight slant with the wind, drawn long as it falls.
      o.position.set(x + (top - y) * 0.06, y, z);
      o.rotation.set(0, 0, -0.06);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

/** A leg on a hinge at its top: `len` long, swinging about x. */
function leg(
  root: Object3D,
  mat: Material,
  x: number,
  top: number,
  z: number,
  len: number,
  r: number,
): Object3D {
  const pivot = new Group();
  pivot.position.set(x, top, z);
  const m = new Mesh(new CylinderGeometry(r, r * 0.85, len, 5), mat);
  m.position.y = -len / 2;
  pivot.add(m);
  root.add(pivot);
  return pivot;
}

/** A beast's moving parts: legs (front left, front right, back left, back right), neck and tail. */
interface Beast {
  readonly root: Group;
  readonly legs: readonly Object3D[];
  readonly neck: Object3D;
  readonly tail: Object3D | null;
}

function legs4(
  root: Object3D,
  mat: Material,
  hx: number,
  hz: number,
  top: number,
  len: number,
  r: number,
): Object3D[] {
  return [
    leg(root, mat, -hx, top, hz, len, r),
    leg(root, mat, hx, top, hz, len, r),
    leg(root, mat, -hx, top, -hz, len, r),
    leg(root, mat, hx, top, -hz, len, r),
  ];
}

/** A rounded part: an icosphere stretched to half sizes `sx`, `sy`, `sz`, as the sheep's fleece is. */
function blob(mat: Material, sx: number, sy: number, sz: number, detail = 1): Mesh {
  const m = new Mesh(new IcosahedronGeometry(1, detail), mat);
  m.scale.set(sx, sy, sz);
  return m;
}

/** A dark hoof at the foot of each leg (`len` long). */
function hooves(legs: readonly Object3D[], len: number, r: number, mat: Material): void {
  for (const l of legs) {
    const h = new Mesh(new CylinderGeometry(r * 0.95, r * 1.1, 0.04, 6), mat);
    h.position.y = -len + 0.02;
    l.add(h);
  }
}

/** Cattle coats: the body, its patches (if any) and the face. */
type CowCoat = { readonly coat: string; readonly patch?: string; readonly face?: string };
const HOLSTEIN: CowCoat = { coat: '#ecebe4', patch: '#2a2724' };
const COW_COATS: readonly CowCoat[] = [
  HOLSTEIN, // black and white
  { coat: '#2a2622' }, // black
  { coat: '#8a4e2c', face: '#ece6da' }, // red with a white face
  { coat: '#c49a62' }, // fawn
  { coat: '#7a5a3e' }, // brown
  { coat: '#ece6da', patch: '#8a4e2c' }, // red and white
  { coat: '#a8a49a' }, // grey
];

/** A cow, built round: a barrel body, a long head with a pale muzzle, its coat one of `COW_COATS`. */
function cow(pick: number): Beast {
  const c = COW_COATS[Math.floor(pick * COW_COATS.length)] ?? HOLSTEIN;
  const coat = solid(c.coat);
  const patch = c.patch ? solid(c.patch) : null;
  const face = c.face ? solid(c.face) : coat;
  const pink = solid(c.coat === '#2a2622' ? '#4a3e38' : '#d8a49a');
  const horn = solid('#e8dcc0');
  const hoof = solid('#2a2420');
  const root = new Group();
  const body = blob(coat, 0.17, 0.15, 0.32);
  body.position.y = 0.45;
  root.add(body);
  const chest = blob(coat, 0.15, 0.15, 0.13);
  chest.position.set(0, 0.45, 0.19);
  root.add(chest);
  const rump = blob(coat, 0.155, 0.145, 0.12);
  rump.position.set(0, 0.47, -0.2);
  root.add(rump);
  if (patch)
    for (const [px, py, pz, s] of [
      [0.12, 0.5, 0.08, 0.11],
      [-0.12, 0.46, -0.12, 0.12],
      [0.03, 0.59, -0.04, 0.1],
      [-0.1, 0.53, 0.18, 0.08],
    ] as const) {
      const p = blob(patch, s * 0.9, s * 0.75, s * 1.15);
      p.position.set(px, py, pz);
      root.add(p);
    }
  const udder = blob(pink, 0.06, 0.04, 0.06);
  udder.position.set(0, 0.3, -0.14);
  root.add(udder);
  const legs = legs4(root, coat, 0.1, 0.22, 0.34, 0.32, 0.04);
  hooves(legs, 0.32, 0.04, hoof);
  const neck = new Group();
  neck.position.set(0, 0.5, 0.28);
  const n = blob(coat, 0.09, 0.1, 0.11);
  n.position.set(0, 0, 0.05);
  neck.add(n);
  const head = blob(patch && pick < 0.15 ? patch : face, 0.075, 0.085, 0.13);
  head.position.set(0, -0.03, 0.19);
  head.rotation.x = 0.35;
  neck.add(head);
  const muzzle = blob(pink, 0.068, 0.055, 0.06);
  muzzle.position.set(0, -0.09, 0.28);
  neck.add(muzzle);
  for (const s of [-1, 1]) {
    const h = new Mesh(new ConeGeometry(0.018, 0.08, 5), horn);
    h.position.set(s * 0.06, 0.07, 0.14);
    h.rotation.z = -s * 0.8;
    neck.add(h);
    const ear = blob(coat, 0.05, 0.016, 0.028);
    ear.position.set(s * 0.1, 0.02, 0.13);
    ear.rotation.z = s * 0.3;
    neck.add(ear);
  }
  root.add(neck);
  const tail = new Group();
  tail.position.set(0, 0.55, -0.31);
  const tm = new Mesh(new CylinderGeometry(0.012, 0.016, 0.3, 5), coat);
  tm.position.y = -0.15;
  tail.add(tm);
  const tuft = blob(patch ?? hoof, 0.025, 0.05, 0.025, 0);
  tuft.position.y = -0.31;
  tail.add(tuft);
  root.add(tail);
  return { root, legs, neck, tail };
}

/** Fleeces: mostly white or cream, now and then a black sheep, with a dark or a pale face. */
type Fleece = { readonly wool: string; readonly face: string; readonly share: number };
const BLACK_SHEEP: Fleece = { wool: '#2c2826', face: '#1c1816', share: 0.14 };
const WHITE_SHEEP: Fleece = { wool: '#ece6d6', face: '#2e2a28', share: 0.5 };
const FLEECES: readonly Fleece[] = [
  BLACK_SHEEP,
  WHITE_SHEEP,
  { wool: '#e4dbc4', face: '#d8c6aa', share: 0.2 },
  { wool: '#d8c8a8', face: '#3a2e26', share: 0.16 },
];

/** A sheep: a fleece, its face and legs, as `FLEECES` picks by `pick`. */
function sheep(winter: boolean, pick: number): Beast {
  let acc = 0;
  const f = FLEECES.find((x) => (acc += x.share) > pick) ?? WHITE_SHEEP;
  const black = f === BLACK_SHEEP;
  const wool = solid(winter && !black ? '#dedad0' : f.wool, 0.95);
  const dark = solid(f.face);
  const root = new Group();
  const body = new Mesh(new IcosahedronGeometry(1, 1), wool);
  body.scale.set(0.2, 0.17, 0.28);
  body.position.y = 0.32;
  root.add(body);
  const legs = legs4(root, dark, 0.09, 0.15, 0.22, 0.22, 0.028);
  const neck = new Group();
  neck.position.set(0, 0.36, 0.22);
  const head = blob(dark, 0.05, 0.055, 0.085);
  head.position.set(0, 0, 0.1);
  head.rotation.x = 0.3;
  neck.add(head);
  const cap = new Mesh(new IcosahedronGeometry(0.07, 0), wool);
  cap.position.set(0, 0.06, 0.04);
  neck.add(cap);
  for (const s of [-1, 1]) {
    const ear = blob(dark, 0.035, 0.012, 0.02);
    ear.position.set(s * 0.07, 0.02, 0.06);
    ear.rotation.z = s * 0.4;
    neck.add(ear);
  }
  root.add(neck);
  return { root, legs, neck, tail: null };
}

/**
 * Where a wanderer is at time `t`: it walks from one spot to the next at `speed`, turning first, then
 * stands (grazes, sniffs) till its next walk. The spots come from `spot(c)` for each cycle c.
 */
function wanderAt(
  t: number,
  period: number,
  speed: number,
  spot: (c: number) => readonly [number, number],
): { x: number; z: number; heading: number; moving: boolean; local: number } {
  const c = Math.floor(t / period);
  const local = t - c * period;
  const [ax, az] = spot(c);
  const [bx, bz] = spot(c + 1);
  const [px, pz] = spot(c - 1);
  const heading = Math.atan2(bx - ax, bz - az);
  const before = Math.atan2(ax - px, az - pz);
  const turn = 0.8;
  const walk = Math.max(0.5, Math.hypot(bx - ax, bz - az) / speed);
  const k = clamp01((local - turn) / walk);
  const e = smooth(k) * 0.3 + k * 0.7;
  return {
    x: ax + (bx - ax) * e,
    z: az + (bz - az) * e,
    heading: turnTo(before, heading, smooth(local / turn)),
    moving: local > turn && local < turn + walk,
    local: local - turn - walk,
  };
}

/** A herd by a field: cows or sheep wandering in the pasture's disc, grazing head down between walks. */
function herd(
  g: Group,
  pasture: readonly [number, number, number],
  n: number,
  kind: 'cow' | 'sheep',
  winter: boolean,
  seed: number,
  height: (x: number, z: number) => number,
): Mover {
  const [hx, hz, hr] = pasture;
  const beasts = Array.from({ length: n }, (_, i) => {
    const b = kind === 'cow' ? cow(hash(i, seed, 231)) : sheep(winter, hash(i, seed, 237));
    const s = kind === 'cow' ? 1.05 + hash(i, seed, 232) * 0.15 : 1 + hash(i, seed, 232) * 0.2;
    b.root.scale.setScalar(s);
    b.root.name = kind;
    b.root.traverse((m) => {
      if (m instanceof Mesh) m.castShadow = true;
    });
    g.add(b.root);
    return { b, k: i, off: hash(i, seed, 233) * 40, period: 13 + hash(i, seed, 234) * 8 };
  });
  // Each beast keeps to its own part of the pasture (a slice of the disc round its middle), so a herd
  // stands spread out, not in a heap.
  const slice = TAU / n;
  const turn0 = hash(seed, 3, 238) * TAU;
  const spot =
    (k: number) =>
    (c: number): readonly [number, number] => {
      const home = turn0 + k * slice;
      const a = home + (hash(c, k + seed * 7, 235) - 0.5) * slice * 0.7;
      const r = (0.35 + 0.65 * Math.sqrt(hash(c, k + seed * 7, 236))) * hr;
      return [hx + Math.cos(a) * r, hz + Math.sin(a) * r];
    };
  const speed = kind === 'cow' ? 0.22 : 0.28;
  const graze = kind === 'cow' ? 1.15 : 1.0;
  // The closest two beasts may stand, centre to centre (a body's length and a little).
  const room = kind === 'cow' ? 0.8 : 0.6;
  const at = beasts.map(() => ({ x: 0, z: 0 }));
  return (t) => {
    const walks = beasts.map(({ k, off, period }) => wanderAt(t + off, period, speed, spot(k)));
    walks.forEach((w, i) => {
      const p = at[i] as { x: number; z: number };
      p.x = w.x;
      p.z = w.z;
    });
    // Any two still too close step apart, kept inside the pasture.
    for (let pass = 0; pass < 3; pass++)
      for (let i = 0; i < at.length; i++)
        for (let j = i + 1; j < at.length; j++) {
          const p = at[i] as { x: number; z: number };
          const q = at[j] as { x: number; z: number };
          const dx = q.x - p.x;
          const dz = q.z - p.z;
          const d = Math.hypot(dx, dz);
          if (d >= room) continue;
          const ux = d > 1e-6 ? dx / d : Math.cos(i + j);
          const uz = d > 1e-6 ? dz / d : Math.sin(i + j);
          const push = (room - d) / 2;
          p.x -= ux * push;
          p.z -= uz * push;
          q.x += ux * push;
          q.z += uz * push;
        }
    for (const p of at) {
      const ox = p.x - hx;
      const oz = p.z - hz;
      const d = Math.hypot(ox, oz);
      if (d > hr) {
        p.x = hx + (ox / d) * hr;
        p.z = hz + (oz / d) * hr;
      }
    }
    beasts.forEach(({ b, k, off }, i) => {
      const tt = t + off;
      const w = walks[i] as ReturnType<typeof wanderAt>;
      const p = at[i] as { x: number; z: number };
      b.root.position.set(p.x, height(p.x, p.z) - 0.02, p.z);
      b.root.rotation.y = w.heading;
      const stride = w.moving ? Math.sin(tt * 5.5) * 0.45 : 0;
      b.legs.forEach((l, j) => (l.rotation.x = j === 0 || j === 3 ? stride : -stride));
      // Head down to graze once it has stood a moment; up while walking, and now and then to look about.
      const down = w.moving ? 0 : smooth(w.local / 0.8) * (1 - smooth((Math.sin(tt * 0.45 + k) - 0.75) * 6));
      b.neck.rotation.x = -0.15 + (graze + Math.sin(tt * 2.4) * 0.06 + 0.15) * down;
      b.neck.rotation.y = (1 - down) * Math.sin(tt * 0.7 + k) * 0.35;
      if (b.tail) b.tail.rotation.z = Math.sin(tt * 2.2 + k) * 0.35;
    });
  };
}

/** A line of land points with its running length, read at any distance along it. */
interface Path {
  readonly pts: readonly LandPoint[];
  readonly cum: readonly number[];
  readonly len: number;
}
function makePath(pts: readonly LandPoint[]): Path {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1] as LandPoint;
    const b = pts[i] as LandPoint;
    cum.push((cum[i - 1] ?? 0) + Math.hypot(b[0] - a[0], b[2] - a[2]));
  }
  return { pts, cum, len: cum[cum.length - 1] ?? 0 };
}
function pathAt(p: Path, s: number, out: Vector3): Vector3 {
  const d = Math.min(p.len, Math.max(0, s));
  let i = 1;
  while (i < p.pts.length - 1 && (p.cum[i] ?? 0) < d) i++;
  const a = p.pts[i - 1] as LandPoint;
  const b = p.pts[i] as LandPoint;
  const c0 = p.cum[i - 1] ?? 0;
  const k = clamp01((d - c0) / Math.max(1e-6, (p.cum[i] ?? 0) - c0));
  return out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
}

/**
 * To and fro along a stretch `len` long at `speed`: out, a wait, a half turn on the spot, back, a wait, a
 * half turn. `s` is the distance along, `back` the half turns made so far (0 to 1 out, 1 to 2 back).
 */
function toAndFro(
  t: number,
  len: number,
  speed: number,
  wait: number,
  turn: number,
): { s: number; flip: number; moving: boolean; back: boolean } {
  const leg = len / speed;
  const half = leg + wait + turn;
  const local = wrap(t, 0, 2 * half);
  const back = local >= half;
  const l = back ? local - half : local;
  const k = clamp01(l / leg);
  const along = smooth(k) * 0.15 + k * 0.85;
  const flip = (back ? 1 : 0) + smooth((l - leg - wait) / turn);
  return { s: back ? len * (1 - along) : len * along, flip, moving: l < leg, back };
}

/** A cart: a horse or an ox in the shafts, a carter on the board, a load of hay, barrels or sacks. */
function cartRig(
  pick: number,
  load: number,
  winter: boolean,
): {
  root: Group;
  legs: Object3D[];
  wheels: Object3D[];
  head: Object3D;
} {
  const root = new Group();
  root.name = 'cart';
  const ox = pick < 0.3;
  // Horses: bay, chestnut, grey, black, dun, palomino (body, mane and lower legs); oxen: fawn to dark.
  const horses = [
    ['#6a4630', '#221a16', '#2a201a'],
    ['#8a4a26', '#6a3418', '#8a4a26'],
    ['#bcb6ac', '#8a847a', '#8a847a'],
    ['#2a2420', '#151210', '#2a2420'],
    ['#b0905e', '#3a2a1e', '#3a2a1e'],
    ['#c9a466', '#efe6d0', '#c9a466'],
  ] as const;
  const oxen = ['#cdbb98', '#8a6a4a', '#5e4c3c', '#e0d6c4'] as const;
  const k = ox ? pick / 0.3 : (pick - 0.3) / 0.7;
  const horse = horses[Math.floor(k * horses.length)] ?? horses[0];
  const coat = solid(ox ? (oxen[Math.floor(k * oxen.length)] ?? oxen[0]) : horse[0]);
  const dark = solid(ox ? '#2e2620' : horse[1]);
  const shins = ox ? coat : solid(horse[2]);
  const wood = solid('#8a6440');
  const woodDark = solid('#5e4430');
  // The beast at the front (+z), built round like the sheep.
  const beast = new Group();
  beast.position.z = 0.42;
  root.add(beast);
  const body = blob(coat, ox ? 0.14 : 0.105, ox ? 0.14 : 0.12, 0.25);
  body.position.y = 0.45;
  beast.add(body);
  const chest = blob(coat, ox ? 0.13 : 0.1, ox ? 0.13 : 0.11, 0.1);
  chest.position.set(0, 0.46, 0.15);
  beast.add(chest);
  const legs = legs4(beast, shins, 0.065, 0.17, 0.36, 0.34, ox ? 0.035 : 0.028);
  hooves(legs, 0.34, ox ? 0.035 : 0.028, solid('#221a16'));
  const head = new Group();
  head.position.set(0, ox ? 0.48 : 0.52, 0.22);
  beast.add(head);
  if (ox) {
    const neck = blob(coat, 0.09, 0.09, 0.09);
    neck.position.set(0, 0, 0.02);
    head.add(neck);
    const skull = blob(coat, 0.08, 0.075, 0.12);
    skull.position.set(0, -0.03, 0.12);
    skull.rotation.x = 0.4;
    head.add(skull);
    const muzzle = blob(solid('#4a3e36'), 0.065, 0.05, 0.05);
    muzzle.position.set(0, -0.08, 0.21);
    head.add(muzzle);
    for (const s of [-1, 1]) {
      const h = new Mesh(new ConeGeometry(0.022, 0.13, 5), solid('#e8dcc0'));
      h.position.set(s * 0.1, 0.06, 0.08);
      h.rotation.z = -s * 1.1;
      head.add(h);
    }
  } else {
    // A long neck rising to the head, a mane along its crest.
    const neck = new Mesh(new CylinderGeometry(0.045, 0.075, 0.28, 7), coat);
    neck.position.set(0, 0.1, 0.05);
    neck.rotation.x = 0.55;
    head.add(neck);
    const skull = blob(coat, 0.05, 0.055, 0.12);
    skull.position.set(0, 0.2, 0.17);
    skull.rotation.x = 0.85;
    head.add(skull);
    const nose = blob(dark, 0.042, 0.04, 0.04);
    nose.position.set(0, 0.11, 0.25);
    head.add(nose);
    const mane = blob(dark, 0.022, 0.15, 0.04);
    mane.position.set(0, 0.15, -0.0);
    mane.rotation.x = 0.55;
    head.add(mane);
    for (const s of [-1, 1]) {
      const ear = new Mesh(new ConeGeometry(0.016, 0.06, 4), coat);
      ear.position.set(s * 0.03, 0.29, 0.12);
      head.add(ear);
    }
  }
  const tail = blob(ox ? coat : dark, ox ? 0.02 : 0.035, ox ? 0.12 : 0.13, ox ? 0.02 : 0.035);
  tail.position.set(0, 0.36, -0.28);
  tail.rotation.x = 0.25;
  beast.add(tail);
  // Shafts from the cart to the beast's shoulders.
  for (const s of [-1, 1]) {
    const shaft = new Mesh(new BoxGeometry(0.025, 0.025, 0.7), woodDark);
    shaft.position.set(s * 0.15, 0.38, 0.22);
    root.add(shaft);
  }
  // The cart behind (-z).
  const cart = new Group();
  cart.position.z = -0.35;
  root.add(cart);
  const bed = new Mesh(new BoxGeometry(0.46, 0.05, 0.62), wood);
  bed.position.y = 0.32;
  cart.add(bed);
  for (const s of [-1, 1]) {
    const side = new Mesh(new BoxGeometry(0.03, 0.12, 0.62), woodDark);
    side.position.set(s * 0.23, 0.4, 0);
    cart.add(side);
  }
  for (const s of [-1, 1]) {
    const end = new Mesh(new BoxGeometry(0.46, 0.12, 0.03), woodDark);
    end.position.set(0, 0.4, s * 0.31);
    cart.add(end);
  }
  const wheels: Object3D[] = [];
  for (const s of [-1, 1]) {
    const w = new Group();
    w.position.set(s * 0.27, 0.18, -0.02);
    const rim = new Mesh(new CylinderGeometry(0.18, 0.18, 0.04, 10), woodDark);
    rim.rotation.z = Math.PI / 2;
    w.add(rim);
    const spoke = new Mesh(new BoxGeometry(0.05, 0.3, 0.04), wood);
    spoke.position.x = s * 0.01;
    w.add(spoke);
    cart.add(w);
    wheels.push(w);
  }
  if (load < 0.45) {
    const hay = new Mesh(new IcosahedronGeometry(1, 1), solid(winter ? '#d8c8a0' : '#d4ae58', 0.98));
    hay.scale.set(0.22, 0.16, 0.28);
    hay.position.set(0, 0.47, -0.03);
    cart.add(hay);
  } else if (load < 0.75) {
    for (const z of [-0.14, 0.12]) {
      const barrel = new Mesh(new CylinderGeometry(0.09, 0.09, 0.2, 8), wood);
      barrel.position.set(0, 0.45, z);
      cart.add(barrel);
    }
  } else {
    const sackMat = solid('#c8b890', 0.98);
    for (const [x, z] of [
      [-0.1, -0.12],
      [0.1, -0.1],
      [0, 0.12],
    ] as const) {
      const sack = new Mesh(new IcosahedronGeometry(1, 0), sackMat);
      sack.scale.set(0.09, 0.07, 0.11);
      sack.position.set(x, 0.42, z);
      cart.add(sack);
    }
  }
  // The carter on the front of the cart.
  const cloth = solid(['#6a4a8a', '#7a3a2a', '#3a5a7a', '#5a6a3a'][Math.floor(load * 4)] ?? '#6a4a8a');
  const carter = new Mesh(new BoxGeometry(0.14, 0.2, 0.12), cloth);
  carter.position.set(0, 0.48, 0.22);
  cart.add(carter);
  const face = new Mesh(new SphereGeometry(0.06, 7, 5), solid('#e0b890'));
  face.position.set(0, 0.64, 0.22);
  cart.add(face);
  const hat = new Mesh(new ConeGeometry(0.09, 0.07, 7), solid('#4a3a28'));
  hat.position.set(0, 0.71, 0.22);
  cart.add(hat);
  return { root, legs, wheels, head };
}

/** Carts walking the roads to and fro, turning about at each end of their stretch. */
function carts(g: Group, roads: readonly (readonly LandPoint[])[], winter: boolean): Mover {
  const HALF = 0.55;
  const list = roads.slice(0, 3).map((pts, i) => {
    const path = makePath(pts);
    const rig = cartRig(hash(i, 2, 241), hash(i, 3, 241), winter);
    rig.root.scale.setScalar(1.1);
    rig.root.traverse((m) => {
      if (m instanceof Mesh) m.castShadow = true;
    });
    g.add(rig.root);
    return { path, rig, off: hash(i, 4, 241) * 60, speed: 0.42 + hash(i, 5, 241) * 0.12 };
  });
  const a = new Vector3();
  const b = new Vector3();
  const m = new Vector3();
  return (t) => {
    for (const { path, rig, off, speed } of list) {
      const span = path.len - 2 * HALF;
      const go = toAndFro(t + off, span, speed, 3, 2.2);
      const s = HALF + go.s;
      pathAt(path, s + HALF, a);
      pathAt(path, s - HALF, b);
      pathAt(path, s, m);
      const yaw = Math.atan2(a.x - b.x, a.z - b.z) + go.flip * Math.PI;
      rig.root.position.set(m.x, m.y, m.z);
      rig.root.rotation.y = yaw;
      // The wheels roll with the distance gone (out and back); the beast steps while it walks.
      const dist = go.back ? 2 * span - go.s : go.s;
      for (const w of rig.wheels) w.rotation.x = dist / 0.18;
      const step = go.moving ? Math.sin(dist * 9) * 0.45 : 0;
      rig.legs.forEach((l, j) => (l.rotation.x = j === 0 || j === 3 ? step : -step));
      rig.head.rotation.x = Math.sin(dist * 9) * (go.moving ? 0.06 : 0);
    }
  };
}

/** A rabbit (a white hare in winter): hops a few times to a new spot, then sits up, ears twitching. */
function rabbits(
  g: Group,
  spots: readonly (readonly [number, number])[],
  winter: boolean,
  height: (x: number, z: number) => number,
): Mover {
  // Wild brown, grey brown, sandy and dark: each rabbit its own.
  const wild = solid(winter ? '#eeeeea' : '#8a7a68');
  const furs = winter ? [wild] : [wild, ...['#6e6052', '#a8916e', '#5a4c40'].map((c) => solid(c))];
  const white = solid('#f4f2ec');
  const list = spots.map(([hx, hz], i) => {
    const fur = furs[Math.floor(hash(i, 7, 253) * furs.length)] ?? wild;
    const root = new Group();
    root.name = 'rabbit';
    const body = new Mesh(new IcosahedronGeometry(1, 1), fur);
    body.scale.set(0.07, 0.07, 0.1);
    body.position.y = 0.08;
    root.add(body);
    const head = new Group();
    head.position.set(0, 0.13, 0.08);
    head.add(new Mesh(new IcosahedronGeometry(0.05, 1), fur));
    const ears: Object3D[] = [];
    for (const s of [-1, 1]) {
      const ear = new Group();
      ear.position.set(s * 0.022, 0.03, -0.01);
      const em = blob(fur, 0.012, 0.05, 0.007);
      em.position.y = 0.05;
      ear.add(em);
      head.add(ear);
      ears.push(ear);
    }
    root.add(head);
    const tail = new Mesh(new IcosahedronGeometry(0.025, 0), white);
    tail.position.set(0, 0.1, -0.1);
    root.add(tail);
    root.scale.setScalar(1.7);
    root.traverse((m) => {
      if (m instanceof Mesh) m.castShadow = true;
    });
    g.add(root);
    const spot = (c: number): readonly [number, number] => {
      const a = hash(c, i, 251) * TAU;
      const r = Math.sqrt(hash(c, i, 252)) * 0.55;
      return [hx + Math.cos(a) * r, hz + Math.sin(a) * r];
    };
    return { root, head, ears, spot, off: hash(i, 3, 251) * 20, period: 4 + hash(i, 4, 251) * 3 };
  });
  return (t) => {
    for (const r of list) {
      const tt = t + r.off;
      const w = wanderAt(tt, r.period, 0.6, r.spot);
      // While moving, three hops: each a small arc.
      const hop = w.moving ? Math.abs(Math.sin(tt * Math.PI * 2.4)) * 0.09 : 0;
      r.root.position.set(w.x, height(w.x, w.z) - 0.02 + hop, w.z);
      r.root.rotation.y = w.heading;
      const sit = w.moving ? 0 : smooth(w.local / 0.4);
      r.root.rotation.x = -0.25 * sit;
      r.head.rotation.x = w.moving ? 0.2 : Math.max(0, Math.sin(tt * 3)) * 0.4 * (1 - sit);
      r.ears.forEach((e, j) => (e.rotation.x = -0.2 + Math.max(0, Math.sin(tt * 2.3 + j * 1.7)) * 0.4));
    }
  };
}

/** A fox trotting about the grass between spots, stopping to sniff the ground. */
function fox(
  g: Group,
  route: readonly (readonly [number, number])[],
  height: (x: number, z: number) => number,
): Mover {
  const red = solid('#c8642a');
  const white = solid('#f0ebe2');
  const dark = solid('#2a2220');
  const root = new Group();
  root.name = 'fox';
  const body = blob(red, 0.065, 0.065, 0.18);
  body.position.y = 0.24;
  root.add(body);
  const belly = blob(white, 0.05, 0.03, 0.12);
  belly.position.set(0, 0.2, 0.06);
  root.add(belly);
  const legs = legs4(root, dark, 0.045, 0.13, 0.2, 0.2, 0.02);
  const neck = new Group();
  neck.position.set(0, 0.29, 0.17);
  const skull = blob(red, 0.06, 0.055, 0.065);
  skull.position.set(0, 0.03, 0.06);
  neck.add(skull);
  const snout = new Mesh(new ConeGeometry(0.04, 0.12, 4), white);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.0, 0.17);
  neck.add(snout);
  for (const s of [-1, 1]) {
    const ear = new Mesh(new ConeGeometry(0.03, 0.08, 4), dark);
    ear.position.set(s * 0.04, 0.12, 0.04);
    neck.add(ear);
  }
  root.add(neck);
  const tail = new Group();
  tail.position.set(0, 0.25, -0.18);
  const brush = new Mesh(new IcosahedronGeometry(1, 1), red);
  brush.scale.set(0.06, 0.06, 0.16);
  brush.position.set(0, -0.02, -0.09);
  brush.rotation.x = 0.4;
  tail.add(brush);
  const tip = new Mesh(new IcosahedronGeometry(0.04, 0), white);
  tip.position.set(0, 0.035, -0.245);
  tail.add(tip);
  root.add(tail);
  root.scale.setScalar(1.5);
  root.traverse((m) => {
    if (m instanceof Mesh) m.castShadow = true;
  });
  g.add(root);
  const spot = (c: number): readonly [number, number] =>
    route[Math.floor(hash(c, 5, 261) * route.length)] ?? [0, 0];
  return (t) => {
    const w = wanderAt(t + 11, 9, 0.85, spot);
    root.position.set(w.x, height(w.x, w.z) - 0.02, w.z);
    root.rotation.y = w.heading;
    const stride = w.moving ? Math.sin(t * 11) * 0.6 : 0;
    legs.forEach((l, j) => (l.rotation.x = j === 0 || j === 3 ? stride : -stride));
    neck.rotation.x = w.moving ? 0.1 : 0.2 + Math.max(0, Math.sin(t * 1.3)) * 0.5;
    tail.rotation.y = Math.sin(t * (w.moving ? 6 : 1.5)) * 0.25;
  };
}

/** Ducks on the river: a mother and her ducklings in a line, paddling up and down a stretch of open water. */
function ducks(g: Group, run: readonly LandPoint[], seed: number): Mover {
  // A stretch of about 3.5 cells from the run's middle.
  const path0 = makePath(run);
  const startS = Math.max(0, path0.len / 2 - 1.75);
  const pts: LandPoint[] = [];
  const v = new Vector3();
  for (let s = startS; s <= Math.min(path0.len, startS + 3.5) + 1e-6; s += 0.25) {
    pathAt(path0, s, v);
    pts.push([v.x, v.y, v.z]);
  }
  const path = makePath(pts);
  const brown = solid('#8a6a4a');
  const green = solid('#2f6a3a', 0.5);
  const yellow = solid('#e8cf5a');
  const bill = solid('#e09a30');
  const birds = [0, 1, 2].map((k) => {
    const root = new Group();
    root.name = 'duck';
    const body = new Mesh(new IcosahedronGeometry(1, 1), k === 0 ? brown : yellow);
    body.scale.set(0.07, 0.05, 0.11);
    root.add(body);
    const head = new Mesh(new IcosahedronGeometry(0.045, 1), k === 0 ? green : yellow);
    head.position.set(0, 0.07, 0.08);
    root.add(head);
    const beak = new Mesh(new BoxGeometry(0.035, 0.015, 0.05), bill);
    beak.position.set(0, 0.06, 0.13);
    root.add(beak);
    root.scale.setScalar(k === 0 ? 1.9 : 1.2);
    g.add(root);
    // Each duckling swims where its mother was a couple of seconds before.
    return { root, lag: k * 2.3 };
  });
  const a = new Vector3();
  const b = new Vector3();
  const len = Math.max(0.2, path.len - 0.2);
  return (t) => {
    for (const d of birds) {
      const go = toAndFro(t + seed * 17 - d.lag, len, 0.16, 4, 1.6);
      const s = 0.1 + go.s;
      pathAt(path, s - 0.08, a);
      pathAt(path, s + 0.08, b);
      const yaw = Math.atan2(b.x - a.x, b.z - a.z) + go.flip * Math.PI;
      pathAt(path, s, a);
      d.root.position.set(a.x, a.y + 0.02 + Math.sin(t * 2.1 + d.lag * 5) * 0.012, a.z);
      d.root.rotation.y = yaw;
      d.root.rotation.z = Math.sin(t * 1.7 + d.lag * 3) * 0.06;
    }
  };
}

/** The deer of `arenaLife`, handed in so this file needs none of its own. */
export type DeerMaker = (g: Group, x: number, z: number, yaw: number, scale: number, y: number) => Mover;

/**
 * The living land's movers, for one land theme. Creatures go into `g` (lit, outlined), clouds, their
 * shadows and rain into `air`.
 */
export function landLife(
  season: Season,
  E: number,
  land: LandLife,
  g: Group,
  air: Group,
  deer: DeerMaker,
): Mover[] {
  const winter = season === 'winter';
  const height = heightGrid(land.height, E + 26);
  const movers: Mover[] = [clouds(air, E, season, height)];

  // Herds by the fields: cattle or sheep, two to three head; in winter a couple of sheep at most.
  const pastures = land.pastures.slice(0, winter ? 1 : 4);
  pastures.forEach((p, i) => {
    const kind =
      winter || (i + Math.floor(hash(Math.round(p[0] * 10), Math.round(p[1] * 10), 271) * 2)) % 2
        ? 'sheep'
        : 'cow';
    const n = winter ? 2 : 2 + Math.floor(hash(i, 2, 271) * 2);
    movers.push(herd(g, p, n, kind, winter, i, height));
  });

  // Small life in the grass, spread out: grass spots taken in a shuffled order, each far from the last.
  const order = land.grass
    .map((s, i) => ({ s, k: hash(i, Math.round(s[0] * 10 + s[1]), 281) }))
    .sort((a, b) => a.k - b.k)
    .map((o) => o.s);
  const taken: (readonly [number, number])[] = [];
  const pick = (n: number, apart: number): (readonly [number, number])[] => {
    const out: (readonly [number, number])[] = [];
    for (const s of order) {
      if (out.length >= n) break;
      if (taken.some((q) => Math.hypot(q[0] - s[0], q[1] - s[1]) < apart)) continue;
      out.push(s);
      taken.push(s);
    }
    return out;
  };
  // Deer at the tree line: on grass next to a tree.
  const deerSpots = land.trees
    .map((tr) => land.grass.find((s) => Math.hypot(s[0] - tr[0], s[1] - tr[1]) < 2.2))
    .filter((s): s is readonly [number, number] => s !== undefined)
    .filter((s, i, all) => all.findIndex((q) => Math.hypot(q[0] - s[0], q[1] - s[1]) < 3) === i)
    .slice(0, 2);
  deerSpots.forEach(([x, z], i) => {
    taken.push([x, z]);
    movers.push(deer(g, x, z, hash(i, 3, 291) * TAU, i === 0 ? 1 : 0.75, height(x, z)));
  });
  const bunnies = pick(winter ? 1 : 4, 2.5);
  if (bunnies.length) movers.push(rabbits(g, bunnies, winter, height));
  const den = pick(1, 2.5)[0];
  if (den) {
    // The fox's round: grass spots within reach of its den, never far enough apart to cross the river.
    const route = land.grass.filter((s) => Math.hypot(s[0] - den[0], s[1] - den[1]) < 1.6);
    if (route.length >= 2) movers.push(fox(g, route, height));
  }
  // Ducks on the open river, one brood to each of two runs.
  land.river.slice(0, 2).forEach((run, i) => movers.push(ducks(g, run, i)));
  if (land.roads.length) movers.push(carts(g, land.roads, winter));
  return movers;
}
