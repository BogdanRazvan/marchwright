/**
 * The battle arena (themes: `arenaThemes.ts`), built from KayKit Dungeon Remastered pieces (CC0, kaylousberg.com): a tiled
 * stone board, a surrounding floor, an arched back wall with banners and mounted torches, pillars,
 * and props (barrels, crates, weapon racks). Returns the group plus flame anchor points so the
 * view can add flickering lights and fire particles.
 */
import {
  Box3,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  TorusGeometry,
  SphereGeometry,
  BufferAttribute,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOARD_H, BOARD_W } from '../core';
import { arenaTheme, type ArenaThemeId } from './arenaThemes';
import { buildCells, buildLand, hash } from './arenaGround';
import { bareLand, layLand, type LandLife } from './arenaLand';
import { landKey, type LandSpot } from './landSpot';
import {
  CASTLE_DEPTH,
  courtyardWalls,
  keepThrone,
  siegeCastle,
  siegeDressing,
  type SiegeDressing,
} from './siegeCastle';
import { buildLife, type ArenaLife } from './arenaLife';

const PIECES = [
  'floor_tile_small',
  'floor_tile_small_decorated',
  'floor_tile_large',
  'floor_tile_large_rocks',
  'wall',
  'wall_arched',
  'wall_pillar',
  'pillar_decorated',
  'column',
  'torch_mounted',
  'torch_lit',
  'banner_patternA_red',
  'banner_patternA_blue',
  'banner_shield_red',
  'banner_shield_blue',
  'barrel_large',
  'keg_decorated',
  'sword_shield',
  'crates_stacked',
  'rubble_half',
  'candle_triple',
] as const;
type Piece = (typeof PIECES)[number];

const url = (p: Piece): string => `${import.meta.env.BASE_URL}models/kaykit-dungeon/${p}.glb`;
let loading: Promise<Map<Piece, GLTF>> | null = null;

export function preloadArena(): Promise<Map<Piece, GLTF>> {
  if (!loading) {
    const loader = new GLTFLoader();
    loading = Promise.all(PIECES.map((p) => loader.loadAsync(url(p)).then((g) => [p, g] as const))).then(
      (list) => new Map(list),
    );
  }
  return loading;
}

export interface Arena {
  readonly group: Group;
  /** World positions of torch flames (for lights and fire particles). */
  readonly flames: readonly Vector3[];
  /** What moves around the board: weather, air and creatures (`arenaLife.ts`). */
  readonly life: ArenaLife;
}

/** KayKit dungeon units: a small floor tile is 2 wide; our board cell is 1. */
const S = 0.5;

/** A theme's built, merged arena before it goes into a view: kept and shared between views. */
interface BuiltArena {
  readonly group: Group;
  readonly flames: readonly Vector3[];
  readonly smoke: readonly Vector3[];
  readonly perches: readonly Vector3[];
  /** Open river water where fish jump (land arenas, spec 0077). */
  readonly water: readonly Vector3[];
  /** The land's spots for its life (land arenas): pastures, grass, roads, river, its height. */
  readonly land?: LandLife;
}

/** Built arenas by theme, and for a land arena by its spot too (spec 0072). */
const built = new Map<string, Promise<BuiltArena>>();

/**
 * The arena for a theme. The first call builds and merges it (a few hundred ms of KayKit
 * clones, terrain and merging); later calls clone the finished scene, which shares its geometry
 * and materials, so a view opens on it at once. Its life is new for each view.
 */
export async function buildArena(
  themeId?: string,
  land?: LandSpot,
  ladders?: readonly number[],
): Promise<Arena> {
  const theme = arenaTheme(themeId);
  const a = await builtArena(theme.id, theme.decor === 'land' ? land : undefined);
  const E = Math.max(BOARD_W, BOARD_H) / 2;
  const group = a.group.clone();
  const flames = a.flames.map((f) => f.clone());
  let smoke = a.smoke;
  // A siege wall's ladders and burning turret dress the castle on the clone: one build serves every siege.
  if (theme.raise) {
    const d = dressingFor(E, theme.raise, ladders ?? []);
    group.add(d.group.clone());
    flames.push(...d.flames.map((f) => f.clone()));
    smoke = [...smoke, ...d.smoke];
  }
  return {
    group,
    flames,
    life: buildLife(theme.id, E, {
      smoke,
      perches: a.perches,
      water: a.water,
      ...(a.land ? { land: a.land } : {}),
    }),
  };
}

/**
 * Builds the arenas of these themes ahead of need, one per idle moment, so even the first visit
 * opens at once. The KayKit pieces are fetched first.
 */
export function prewarmArenas(ids: readonly string[]): void {
  const idle = (fn: () => void): void => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 2000 });
    else setTimeout(fn, 50);
  };
  const queue = [...new Set(ids)];
  const next = (): void => {
    const id = queue.shift();
    if (id === undefined) return;
    idle(() => {
      builtArena(arenaTheme(id).id).then(next, next);
    });
  };
  idle(() => {
    preloadArena().then(next, () => undefined);
  });
}

/** Each ladder set's castle dressing, built once and cloned onto every arena that shows it. */
const dressings = new Map<string, SiegeDressing>();
function dressingFor(E: number, raise: number, ladders: readonly number[]): SiegeDressing {
  const key = `${E}/${raise}/${ladders.join(',')}`;
  let d = dressings.get(key);
  if (!d) {
    d = siegeDressing(E, raise, ladders);
    dressings.set(key, d);
  }
  return d;
}

/** The theme's shared build, made on first ask. */
function builtArena(id: ArenaThemeId, land?: LandSpot): Promise<BuiltArena> {
  const key = land ? `${id}#${landKey(land)}` : id;
  let job = built.get(key);
  if (!job) {
    // Land arenas are one per place: keep only the last few.
    if (land) {
      const lands = [...built.keys()].filter((k) => k.includes('#'));
      for (const k of lands.slice(0, Math.max(0, lands.length - 5))) built.delete(k);
    }
    job = buildArenaOnce(id, land);
    built.set(key, job);
    // A failed build (a model that would not load) is tried again next time.
    job.catch(() => built.delete(key));
  }
  return job;
}

async function buildArenaOnce(themeId: ArenaThemeId, land?: LandSpot): Promise<BuiltArena> {
  const theme = arenaTheme(themeId);
  const gltfs = await preloadArena();
  const group = new Group();
  const flames: Vector3[] = [];
  // Spots the arena's life uses: smoke over the lava, crows on the graves.
  const smoke: Vector3[] = [];
  const perches: Vector3[] = [];
  const water: Vector3[] = [];
  let landLife: LandLife | undefined;
  const rgb = (c: readonly [number, number, number]): Color => new Color(c[0], c[1], c[2]);

  const place = (p: Piece, x: number, y: number, z: number, rotY = 0, scale = S, tint?: Color): Object3D => {
    const g = gltfs.get(p);
    if (!g) return new Group();
    const o = g.scene.clone(true);
    o.position.set(x, y, z);
    o.rotation.y = rotY;
    o.scale.setScalar(scale);
    const floor = p.startsWith('floor_');
    o.traverse((m) => {
      if (!(m instanceof Mesh)) return;
      // Floors only receive: their shadows fall on nothing.
      m.castShadow = !floor;
      m.receiveShadow = true;
      // The tint rides in the vertices once the arena is merged (see mergeArena).
      if (tint) (m.userData as { tint?: Color }).tint = tint;
    });
    group.add(o);
    return o;
  };
  /** A piece built in code (a tree, a snowdrift, an ice spike), in the theme's own material. */
  const shape = (
    geo: BufferGeometry,
    mat: MeshStandardMaterial,
    x: number,
    y: number,
    z: number,
    cast = true,
  ): Mesh => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // The board: one cell each, alternating shades, the enemy half its own tint. The dungeon lays
  // KayKit's flagstones; every other theme its own ground (`arenaGround.ts`).
  const t = theme.tiles;
  const [light, darkT, warm, warmDark] = [rgb(t.light), rgb(t.dark), rgb(t.enemy), rgb(t.enemyDark)];
  const cellTint = (x: number, y: number): Color => {
    const enemy = y < BOARD_H / 2;
    const alt = (x + y) % 2 === 0;
    return enemy ? (alt ? warm : warmDark) : alt ? light : darkT;
  };

  // Everything around the board is laid out from its half-extent, so the arena follows the
  // board size: E is the distance from the centre to the board's edge.
  const E = Math.max(BOARD_W, BOARD_H) / 2;
  const span = Math.ceil((E + 3) / 2);

  if (theme.ground === 'flagstone') {
    const tileTop = topOf(gltfs.get('floor_tile_small')?.scene) * S;
    for (let y = 0; y < BOARD_H; y++)
      for (let x = 0; x < BOARD_W; x++)
        place(
          'floor_tile_small',
          x - (BOARD_W - 1) / 2,
          0.06 - tileTop,
          y - (BOARD_H - 1) / 2,
          0,
          S * 0.985,
          cellTint(x, y),
        );
    // Surrounding floor, a step below the board.
    const outer = rgb(theme.outer);
    for (let gx = -span; gx <= span; gx++)
      for (let gz = -span + 1; gz <= span - 1; gz++) {
        const x = gx * 2;
        const z = gz * 2;
        const underBoard = Math.abs(x) <= E && Math.abs(z) <= E;
        const rocky = !underBoard && (gx * 7 + gz * 3) % 5 === 0;
        place(rocky ? 'floor_tile_large_rocks' : 'floor_tile_large', x, -0.12, z, 0, S, outer);
      }
  } else {
    // A siege raises the enemy half as the castle's wall walk (spec 0097).
    const raise = theme.raise ?? 0;
    for (const m of buildCells(
      theme.ground,
      (x, y) => cellTint(x, y).toArray() as [number, number, number],
      (_x, y) => (y < BOARD_H / 2 ? raise : 0),
    ))
      group.add(m);
    group.add(buildLand(theme.ground, E));
  }

  const wallTint = rgb(theme.wall);
  const wallZ = -(E + 1.6);
  const sideX = E + 3.2;
  const c = E + 0.75;
  const o = E + 1.2;
  const cornerTorches = (): void => {
    for (const [x, z] of [
      [-c, -(E + 0.6)],
      [c, -(E + 0.6)],
      [-c, E + 0.5],
      [c, E + 0.5],
    ] as const) {
      place('torch_lit', x, -0.12, z, 0, S * 1.1);
      flames.push(new Vector3(x, 0.62, z));
    }
  };
  const hall = (banners: readonly Piece[]): void => {
    // Back wall with arches, pillars, banners and mounted torches; side walls framing the arena.
    for (let i = -span; i <= span; i++)
      place(i % 2 === 0 ? 'wall_arched' : 'wall', i * 2, -0.12, wallZ, 0, S, wallTint);
    const torchXs = [-(E + 1), -1, E - 1];
    for (const x of torchXs) place('wall_pillar', x, -0.12, wallZ + 0.1, 0, S, wallTint);
    const [b0, b1, b2, b3] = banners;
    if (b0) place(b0, -3, 0.25, wallZ + 0.42, 0, S * 0.9);
    if (b1) place(b1, 3, 0.25, wallZ + 0.42, 0, S * 0.9);
    if (b2) place(b2, -1, 0.35, wallZ + 0.4, 0, S * 0.85);
    if (b3) place(b3, 1, 0.35, wallZ + 0.4, 0, S * 0.85);
    for (const x of torchXs) {
      place('torch_mounted', x, 0.75, wallZ + 0.55, 0, S);
      flames.push(new Vector3(x, 1.38, wallZ + 0.8));
    }
    for (const side of [-1, 1]) {
      for (let k = 0; k < span + 1; k++)
        place('wall', side * sideX, -0.12, wallZ + 1 + k * 2, Math.PI / 2, S, wallTint);
      place('pillar_decorated', side * (sideX - 0.4), -0.12, wallZ + 0.2, 0, S * 0.8, wallTint);
    }
  };

  if (theme.decor === 'dungeon') {
    hall(['banner_shield_red', 'banner_shield_blue', 'banner_patternA_red', 'banner_patternA_blue']);
    cornerTorches();
    // Props, just outside the board.
    place('barrel_large', -(o + 0.2), -0.12, -(E - 0.7), 0.4, S * 0.7);
    place('crates_stacked', o + 0.4, -0.12, -(E - 0.9), -0.3, S * 0.7);
    place('keg_decorated', o + 0.3, -0.12, 0.4, Math.PI / 2, S * 0.6);
    place('sword_shield', -(o + 1.3), 0.15, -1.2, Math.PI / 2, S * 0.7);
    place('rubble_half', -(o + 0.6), -0.12, 2.2, 0.8, S * 0.45);
    place('barrel_large', o, -0.12, E - 1.4, 1.1, S * 0.6);
    place('candle_triple', -(E + 0.4), -0.12, E + 0.9, 0, S);
    place('candle_triple', E + 0.4, -0.12, E + 0.9, 0, S);
  } else if (theme.decor === 'frost_hall') {
    // A hall gone to ice: blue banners, witchfire, snowdrifts heaped along the walls, ice spikes.
    hall(['banner_shield_blue', 'banner_shield_blue', 'banner_patternA_blue', 'banner_patternA_blue']);
    cornerTorches();
    const snow = new MeshStandardMaterial({ color: '#d6eaff', roughness: 0.9, metalness: 0 });
    const ice = new MeshStandardMaterial({ color: '#a8dcf4', roughness: 0.25, metalness: 0.1 });
    const drift = new SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const drifts: readonly (readonly [number, number, number, number])[] = [
      [-(o + 0.3), -(E - 0.6), 0.9, 0.35],
      [o + 0.4, -(E - 1.2), 1.1, 0.4],
      [-(o + 0.6), 1.6, 0.8, 0.3],
      [o + 0.5, 1.2, 1.0, 0.32],
      [-(E + 0.6), E + 1.0, 0.7, 0.25],
      [E + 0.7, E + 1.1, 0.8, 0.28],
      [0, wallZ + 0.9, 1.6, 0.3],
    ];
    for (const [x, z, r, h] of drifts) shape(drift, snow, x, -0.12, z).scale.set(r, h, r * 0.8);
    const spike = new ConeGeometry(0.16, 1, 6);
    const spikes: readonly (readonly [number, number, number])[] = [
      [-(o + 0.9), -(E - 1.4), 0.9],
      [-(o + 0.6), -(E - 1.8), 0.6],
      [o + 1.0, -0.4, 1.0],
      [o + 0.7, -0.9, 0.65],
      [-(o + 1.0), 3.2, 0.75],
      [o + 0.9, 3.0, 0.85],
    ];
    for (const [x, z, h] of spikes) shape(spike, ice, x, -0.12 + h / 2, z).scale.set(1, h, 1);
    place('crates_stacked', o + 0.5, -0.12, -(E - 2.2), -0.3, S * 0.6, rgb([0.7, 0.76, 0.82]));
    place('rubble_half', -(o + 0.4), -0.12, -0.6, 0.8, S * 0.45, wallTint);
  } else if (theme.decor === 'forest_glade') {
    // A glade in daylight: no walls and no fire, a wood of pines around soft grass, ferns, bushes,
    // mushrooms, wildflowers, a mossy log and standing stones.
    const bark = new MeshStandardMaterial({ color: '#5a4030', roughness: 0.95, metalness: 0 });
    const pine = new MeshStandardMaterial({ color: '#2f5a34', roughness: 0.9, metalness: 0 });
    const pineDark = new MeshStandardMaterial({ color: '#244a2a', roughness: 0.9, metalness: 0 });
    const leafy = new MeshStandardMaterial({ color: '#4a7a32', roughness: 0.9, metalness: 0 });
    const fern = new MeshStandardMaterial({ color: '#5c8c3a', roughness: 0.9, metalness: 0 });
    const moss = new MeshStandardMaterial({ color: '#5a7a3a', roughness: 0.95, metalness: 0 });
    const trunk = new CylinderGeometry(0.12, 0.16, 1, 7);
    const cone = new ConeGeometry(1, 1, 8);
    const tree = (x: number, z: number, h: number, dark: boolean): void => {
      shape(trunk, bark, x, -0.12 + 0.35 * h, z).scale.set(1, 0.7 * h, 1);
      const leaf = dark ? pineDark : pine;
      for (let k = 0; k < 3; k++) {
        const r = (0.75 - k * 0.18) * h * 0.55;
        shape(cone, leaf, x, -0.12 + (0.7 + k * 0.45) * h, z).scale.set(r, 0.8 * h * 0.55, r);
      }
    };
    // Two rows of trees ring the clearing, thicker at the back; the front stays open for the bench.
    for (let row = 0; row < 2; row++) {
      for (let i = -span - row; i <= span + row; i++)
        tree(
          i * 2 + row + (hash(i, row, 1) - 0.5) * 0.8,
          wallZ - row * 1.9 + (hash(i, row, 2) - 0.5) * 0.6,
          2.4 + row * 0.5 + hash(i, row, 3) * 1.0,
          (i + row) % 2 === 0,
        );
      for (const side of [-1, 1])
        for (let k = 0; k < span + 1; k++)
          tree(
            side * (sideX - 0.2 + row * 1.9 + (hash(k, side, 4 + row) - 0.5) * 0.6),
            wallZ + 1.8 + k * 2.2 + row * 1.1,
            2.0 + row * 0.6 + hash(k, side, 6 + row) * 0.9,
            (k + side + row) % 2 === 0,
          );
    }
    // Bushes and ferns along the tree line.
    const bush = new SphereGeometry(1, 9, 7);
    for (const [x, z, r] of [
      [-(o + 0.9), -(E - 0.4), 0.45],
      [o + 1.1, -(E - 2.2), 0.5],
      [-(o + 1.2), 1.0, 0.4],
      [o + 0.9, 2.2, 0.42],
      [-2.2, wallZ + 1.1, 0.5],
      [2.6, wallZ + 1.2, 0.45],
    ] as const)
      shape(bush, leafy, x, -0.12 + r * 0.5, z).scale.set(r * 1.3, r, r * 1.1);
    const frond = new ConeGeometry(0.06, 1, 4);
    let n = 0;
    for (const [x, z] of [
      [-(o + 0.3), -(E - 1.6)],
      [o + 0.4, -0.6],
      [-(o + 0.5), 2.8],
      [o + 0.3, E - 0.4],
      [-0.6, wallZ + 1.4],
    ] as const)
      for (let j = 0; j < 7; j++, n++) {
        const f = shape(frond, fern, x, 0.08, z);
        f.scale.set(1, 0.45 + hash(n, 0, 8) * 0.2, 1);
        f.rotation.set(0.9, (j / 7) * Math.PI * 2, 0, 'YXZ');
      }
    // Mushrooms: pale stems, red caps.
    const stem = new CylinderGeometry(0.03, 0.04, 0.14, 6);
    const capGeo = new SphereGeometry(0.08, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    const capMat = new MeshStandardMaterial({ color: '#c0392b', roughness: 0.7, metalness: 0 });
    const stemMat = new MeshStandardMaterial({ color: '#efe6d2', roughness: 0.8, metalness: 0 });
    for (const [x, z] of [
      [-(o + 0.1), 0.4],
      [-(o + 0.25), 0.6],
      [o + 0.2, 1.4],
      [o + 0.05, -(E - 1.0)],
    ] as const) {
      shape(stem, stemMat, x, -0.05, z);
      shape(capGeo, capMat, x, 0.02, z);
    }
    // Wildflowers dotted through the grass outside the board.
    const petal = new SphereGeometry(0.04, 6, 4);
    const flowers = ['#f4f0e0', '#f2d24a', '#b48ae0'].map(
      (c) => new MeshStandardMaterial({ color: c, roughness: 0.8, metalness: 0 }),
    );
    for (let i = 0; i < 70; i++) {
      const a = hash(i, 0, 11) * Math.PI * 2;
      const r = E + 0.5 + hash(i, 0, 12) * 3.5;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) < E + 0.3 && Math.abs(z) < E + 0.3) continue;
      shape(petal, flowers[i % 3] as MeshStandardMaterial, x, -0.02, z, false);
    }
    // A mossy fallen log, standing stones and a boulder.
    const log = new CylinderGeometry(0.22, 0.26, 2.2, 9);
    shape(log, bark, -(o + 0.7), 0.1, -1.8).rotation.set(Math.PI / 2, 0, 0.3);
    const mossy = shape(log, moss, -(o + 0.7), 0.17, -1.8);
    mossy.rotation.set(Math.PI / 2, 0, 0.3);
    mossy.scale.set(0.95, 0.9, 0.7);
    const stone = new MeshStandardMaterial({ color: '#8a8a80', roughness: 0.95, metalness: 0 });
    const menhir = new BoxGeometry(0.45, 1.3, 0.35);
    shape(menhir, stone, o + 0.6, 0.45, -(E - 1.6)).rotation.set(-0.05, -0.3, 0.08);
    const boulder = new DodecahedronGeometry(0.45, 0);
    shape(boulder, stone, o + 0.7, 0.05, 3.0).scale.set(1.2, 0.6, 1);
    shape(boulder, moss, -(o + 0.6), 0.0, 2.2).scale.set(0.8, 0.5, 0.9);
  } else if (theme.decor === 'cathedral') {
    // The nave: pale stone, crimson banners, columns down both sides, candles everywhere.
    hall(['banner_shield_red', 'banner_shield_red', 'banner_patternA_red', 'banner_patternA_red']);
    cornerTorches();
    for (const side of [-1, 1])
      for (let k = 0; k < 4; k++)
        place('column', side * (E + 1.3), -0.12, -(E - 0.6) + k * 2.2, 0, S, wallTint);
    for (const [x, z] of [
      [-(E + 0.4), -(E + 0.9)],
      [E + 0.4, -(E + 0.9)],
      [-(E + 0.4), E + 0.9],
      [E + 0.4, E + 0.9],
      [-(o + 0.2), 0.8],
      [o + 0.2, -0.8],
    ] as const) {
      place('candle_triple', x, -0.12, z, 0, S);
      flames.push(new Vector3(x, 0.35, z));
    }
  } else if (theme.decor === 'siege_keep') {
    // The keep's great hall (spec 0104): blue banners, columns, candles, and the lord's throne at the back.
    hall(['banner_shield_blue', 'banner_shield_blue', 'banner_patternA_blue', 'banner_patternA_blue']);
    cornerTorches();
    for (const side of [-1, 1])
      for (let k = 0; k < 4; k++)
        place('column', side * (E + 1.3), -0.12, -(E - 0.6) + k * 2.2, 0, S, wallTint);
    for (const [x, z] of [
      [-1.3, -(E + 0.7)],
      [1.3, -(E + 0.7)],
      [-(o + 0.2), 1.4],
      [o + 0.2, -1.4],
    ] as const) {
      place('candle_triple', x, -0.12, z, 0, S);
      flames.push(new Vector3(x, 0.35, z));
    }
    group.add(keepThrone(E));
  } else if (theme.decor === 'siege_courtyard') {
    // Inside the castle (spec 0104): the bailey's walls close the board in on every side.
    landLife = bareLand('bailey', E);
    const yard = courtyardWalls(E);
    group.add(yard.group);
    perches.push(...yard.perches);
  } else if (theme.decor === 'ember_pit') {
    // A volcanic cave: no walls, basalt spires, glowing lava pools that light the board.
    const basalt = new MeshStandardMaterial({ color: '#2a2422', roughness: 0.95, metalness: 0 });
    const lava = new MeshStandardMaterial({
      color: '#ff5a1c',
      emissive: '#ff4a10',
      emissiveIntensity: 1.6,
      roughness: 0.6,
    });
    const pool = new CylinderGeometry(1, 1, 0.04, 18);
    for (const [x, z, r] of [
      [-(o + 0.6), -(E - 1.2), 0.9],
      [o + 0.7, 0.2, 1.1],
      [-(o + 0.4), 2.6, 0.7],
      [0, wallZ + 0.8, 1.3],
      [o + 0.4, -(E - 0.4), 0.6],
    ] as const) {
      shape(pool, lava, x, -0.1, z, false).scale.set(r, 1, r * 0.8);
      flames.push(new Vector3(x, 0.2, z));
      smoke.push(new Vector3(x, 0.2, z));
    }
    const spire = new ConeGeometry(0.35, 1, 6);
    for (let i = -span; i <= span; i++) {
      const h = 1.6 + ((i * 7 + 21) % 5) * 0.4;
      shape(spire, basalt, i * 2 + 0.3, -0.12 + h / 2, wallZ - 0.2).scale.set(1.2, h, 1.2);
    }
    for (const side of [-1, 1])
      for (let k = 0; k < span; k++) {
        const h = 1.2 + ((k * 3 + (side > 0 ? 1 : 0)) % 4) * 0.35;
        shape(spire, basalt, side * (sideX - 0.3), -0.12 + h / 2, wallZ + 1.6 + k * 2.2).scale.set(1, h, 1);
      }
    place('rubble_half', -(o + 0.4), -0.12, 0.4, 0.8, S * 0.5, rgb([0.3, 0.26, 0.24]));
    place('sword_shield', o + 1.2, 0.15, 1.8, -Math.PI / 2, S * 0.7);
  } else if (theme.decor === 'temple_court') {
    // A temple courtyard: red lacquer gates, cherry trees in bloom, paper lanterns.
    const lacquer = new MeshStandardMaterial({ color: '#b02a22', roughness: 0.5, metalness: 0.05 });
    const black = new MeshStandardMaterial({ color: '#2a1c18', roughness: 0.6, metalness: 0 });
    const bark = new MeshStandardMaterial({ color: '#4a3028', roughness: 0.9, metalness: 0 });
    const bloom = new MeshStandardMaterial({ color: '#f2b0c4', roughness: 0.85, metalness: 0 });
    const paper = new MeshStandardMaterial({
      color: '#ffcf9a',
      emissive: '#ff8a40',
      emissiveIntensity: 0.9,
      roughness: 0.8,
    });
    const post = new CylinderGeometry(0.12, 0.14, 2.4, 10);
    const beam = new BoxGeometry(1, 0.16, 0.22);
    const gate = (x: number, z: number, w: number): void => {
      shape(post, lacquer, x - w / 2, 1.08, z);
      shape(post, lacquer, x + w / 2, 1.08, z);
      shape(beam, black, x, 2.3, z).scale.set(w + 0.9, 1, 1);
      shape(beam, lacquer, x, 1.85, z).scale.set(w + 0.3, 0.8, 0.8);
    };
    gate(0, wallZ + 0.4, 3.2);
    gate(-(sideX - 0.6), -1, 1.4);
    gate(sideX - 0.6, -1, 1.4);
    const trunk = new CylinderGeometry(0.1, 0.16, 1, 7);
    const puff = new SphereGeometry(1, 10, 8);
    const cherry = (x: number, z: number, h: number): void => {
      shape(trunk, bark, x, -0.12 + 0.5 * h, z).scale.set(1, h, 1);
      for (const [dx, dy, dz, r] of [
        [0, 1.05, 0, 0.6],
        [0.4, 0.9, 0.2, 0.45],
        [-0.4, 0.95, -0.15, 0.45],
        [0.1, 0.85, -0.4, 0.4],
      ] as const)
        shape(puff, bloom, x + dx * h, -0.12 + dy * h, z + dz * h, true).scale.setScalar(r * h * 0.8);
    };
    cherry(-(o + 0.8), -(E - 0.8), 1.8);
    cherry(o + 0.9, -(E - 1.4), 2.0);
    cherry(-(o + 1.0), 2.4, 1.6);
    cherry(o + 0.8, 2.6, 1.7);
    const lantern = new SphereGeometry(0.2, 10, 8);
    for (const [x, z] of [
      [-c, -(E + 0.6)],
      [c, -(E + 0.6)],
      [-c, E + 0.5],
      [c, E + 0.5],
    ] as const) {
      shape(post, black, x, 0.2, z).scale.set(0.4, 0.3, 0.4);
      shape(lantern, paper, x, 0.68, z).scale.set(1, 1.3, 1);
      flames.push(new Vector3(x, 0.7, z));
    }
  } else if (theme.decor === 'barrow_field') {
    // A burial ground in the open: no walls and no torches, rows of tombstones, bare trees, tufts of
    // dead grass, and green grave lights hanging over the corners.
    const grave = new MeshStandardMaterial({ color: '#7a7e76', roughness: 0.95, metalness: 0 });
    const dead = new MeshStandardMaterial({ color: '#3a3430', roughness: 0.95, metalness: 0 });
    const stone = new BoxGeometry(0.4, 0.6, 0.12);
    const cap = new CylinderGeometry(0.2, 0.2, 0.12, 10, 1, false, 0, Math.PI);
    const tomb = (x: number, z: number, tilt: number): void => {
      shape(stone, grave, x, 0.18, z).rotation.z = tilt;
      const t = shape(cap, grave, x, 0.48, z);
      t.rotation.set(Math.PI / 2, 0, Math.PI / 2 + tilt);
      if (perches.length < 4 && hash(x, z, 30) < 0.35) perches.push(new Vector3(x, 0.56, z));
    };
    for (let i = -span; i <= span; i++)
      tomb(i * 1.6, wallZ + 0.6 + (i % 2) * 0.4, ((i * 5) % 3) * 0.08 - 0.08);
    for (const side of [-1, 1])
      for (let k = 0; k < span + 1; k++)
        tomb(side * (sideX - 0.6 + (k % 2) * 0.5), wallZ + 2 + k * 1.8, side * 0.06);
    const limb = new CylinderGeometry(0.05, 0.1, 1, 6);
    const deadTree = (x: number, z: number, h: number): void => {
      shape(limb, dead, x, -0.12 + h / 2, z).scale.set(1.6, h, 1.6);
      for (const [ry, rz, y] of [
        [0, 0.9, 0.7],
        [2.1, -0.8, 0.8],
        [4.2, 0.7, 0.55],
      ] as const) {
        const b = shape(limb, dead, x, -0.12 + y * h, z);
        b.scale.set(0.8, h * 0.45, 0.8);
        b.rotation.set(0, ry, rz);
      }
    };
    deadTree(-(o + 0.9), -(E - 1.0), 2.2);
    deadTree(o + 1.0, 0.6, 2.0);
    deadTree(-(o + 0.6), 2.8, 1.7);
    deadTree(-3.4, wallZ - 1.2, 2.6);
    deadTree(4.2, wallZ - 0.8, 2.3);
    const straw = new MeshStandardMaterial({ color: '#8a8456', roughness: 0.95, metalness: 0 });
    const blade = new ConeGeometry(0.025, 1, 3);
    for (let i = 0; i < 26; i++) {
      const a = hash(i, 0, 21) * Math.PI * 2;
      const r = E + 0.6 + hash(i, 0, 22) * 3;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) < E + 0.3 && Math.abs(z) < E + 0.3) continue;
      for (let j = 0; j < 5; j++) {
        const h = 0.25 + hash(i, j, 23) * 0.2;
        const b = shape(
          blade,
          straw,
          x + (hash(i, j, 24) - 0.5) * 0.2,
          -0.12 + h / 2,
          z + (hash(i, j, 25) - 0.5) * 0.2,
        );
        b.scale.set(1, h, 1);
        b.rotation.set((hash(i, j, 26) - 0.5) * 0.6, 0, (hash(i, j, 27) - 0.5) * 0.6);
      }
    }
    const ghost = new MeshStandardMaterial({
      color: '#b8ffc0',
      emissive: '#6aff7a',
      emissiveIntensity: 1.5,
      roughness: 0.5,
    });
    const orb = new SphereGeometry(0.1, 8, 6);
    for (const [x, z, y] of [
      [-c, -(E + 0.6), 0.9],
      [c, -(E + 0.6), 0.75],
      [-c, E + 0.5, 0.7],
      [c, E + 0.5, 0.85],
    ] as const) {
      shape(orb, ghost, x, y, z, false);
      flames.push(new Vector3(x, y, z));
    }
  } else if (theme.decor === 'sunken_ruins') {
    // A buried city: broken columns half sunk in sand, dunes, crumbled walls.
    const sand = new MeshStandardMaterial({ color: '#d8b880', roughness: 0.95, metalness: 0 });
    const dune = new SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    for (const [x, z, r, h] of [
      [-(o + 0.6), -(E - 0.8), 1.3, 0.4],
      [o + 0.8, -(E - 2.0), 1.5, 0.45],
      [-(o + 0.8), 2.0, 1.1, 0.35],
      [o + 0.6, 2.6, 1.2, 0.35],
      [-2.5, wallZ + 0.7, 1.8, 0.5],
      [2.8, wallZ + 0.9, 1.6, 0.45],
    ] as const)
      shape(dune, sand, x, -0.12, z).scale.set(r, h, r * 0.8);
    for (let i = -span; i <= span; i += 2)
      place(i % 4 === 0 ? 'wall' : 'wall_arched', i * 2, -0.6, wallZ, 0, S, wallTint);
    for (const [x, z, broken] of [
      [-(o + 0.2), -(E - 2.2), false],
      [o + 0.3, -0.4, true],
      [-(o + 0.4), 0.8, true],
      [o + 0.2, E - 0.6, false],
      [-1.2, wallZ + 1.2, true],
    ] as const)
      place(
        broken ? 'rubble_half' : 'column',
        x,
        broken ? -0.12 : -0.4,
        z,
        0.3,
        broken ? S * 0.6 : S,
        wallTint,
      );
    // Fallen column drums and loose blocks, half in the sand; the midday sun is the only light.
    const sandstone = new MeshStandardMaterial({ color: '#d8c094', roughness: 0.95, metalness: 0 });
    const drum = new CylinderGeometry(0.32, 0.32, 0.6, 12);
    for (const [x, z, ry] of [
      [-(o + 0.9), -0.4, 0.4],
      [-(o + 1.4), 0.3, 0.6],
      [o + 1.0, 1.6, -0.3],
      [1.8, wallZ + 1.6, 1.2],
    ] as const)
      shape(drum, sandstone, x, 0.12, z).rotation.set(Math.PI / 2, ry, 0, 'YXZ');
    const block = new BoxGeometry(0.6, 0.4, 0.45);
    for (const [x, z, ry] of [
      [o + 0.6, -(E - 0.6), 0.3],
      [-(o + 0.4), E - 0.4, -0.5],
      [-3.4, wallZ + 1.4, 0.2],
    ] as const)
      shape(block, sandstone, x, 0.05, z).rotation.set(0.1, ry, 0.08);
  } else if (theme.decor === 'mire') {
    // A drowned wood: black pools, reeds, rotten stumps and pale marsh lights.
    const water = new MeshStandardMaterial({ color: '#16241a', roughness: 0.15, metalness: 0.4 });
    const reed = new MeshStandardMaterial({ color: '#6a7a3a', roughness: 0.9, metalness: 0 });
    const rot = new MeshStandardMaterial({ color: '#3e3424', roughness: 0.95, metalness: 0 });
    const wisp = new MeshStandardMaterial({
      color: '#d8ffa0',
      emissive: '#b8ff70',
      emissiveIntensity: 1.4,
      roughness: 0.5,
    });
    const pool = new CylinderGeometry(1, 1, 0.03, 18);
    for (const [x, z, r] of [
      [-(o + 0.7), -(E - 1.2), 1.1],
      [o + 0.8, -(E - 2.4), 1.3],
      [-(o + 0.5), 2.2, 0.9],
      [o + 0.6, 2.4, 1.0],
      [0, wallZ + 0.9, 1.6],
    ] as const)
      shape(pool, water, x, -0.1, z, false).scale.set(r, 1, r * 0.75);
    const blade = new ConeGeometry(0.03, 1, 4);
    let k = 0;
    for (const [x, z] of [
      [-(o + 1.4), -(E - 0.8)],
      [o + 1.6, -(E - 2.0)],
      [-(o + 1.2), 2.6],
      [o + 1.3, 2.8],
      [-1.4, wallZ + 1.2],
      [1.6, wallZ + 1.0],
    ] as const)
      for (let j = 0; j < 6; j++, k++) {
        const h = 0.6 + ((k * 7) % 5) * 0.12;
        shape(
          blade,
          reed,
          x + ((j * 37) % 9) * 0.06 - 0.24,
          -0.12 + h / 2,
          z + ((j * 23) % 7) * 0.06 - 0.18,
        ).scale.set(1, h, 1);
      }
    const stump = new CylinderGeometry(0.18, 0.26, 1, 7);
    for (let i = -span; i <= span; i++) {
      const h = 1.2 + ((i * 5 + 15) % 4) * 0.5;
      shape(stump, rot, i * 2 + 0.4, -0.12 + h / 2, wallZ - 0.3).scale.set(1, h, 1);
    }
    for (const side of [-1, 1])
      for (let j = 0; j < span; j++) {
        const h = 0.9 + ((j + (side > 0 ? 2 : 0)) % 3) * 0.5;
        shape(stump, rot, side * (sideX - 0.4), -0.12 + h / 2, wallZ + 1.8 + j * 2.2).scale.set(1, h, 1);
      }
    const orb = new SphereGeometry(0.09, 8, 6);
    for (const [x, z] of [
      [-c, -(E + 0.6)],
      [c, -(E + 0.6)],
      [-c, E + 0.5],
      [c, E + 0.5],
    ] as const) {
      shape(orb, wisp, x, 0.75, z, false);
      flames.push(new Vector3(x, 0.75, z));
    }
  } else if (theme.decor === 'land') {
    // The map's own land around the fight's place (spec 0072); just the season's ground when none is given.
    if (theme.ground !== 'flagstone') {
      // A siege's castle stands behind the enemy edge: the land keeps clear of it.
      const back = theme.raise ? CASTLE_DEPTH : 0;
      landLife = land ? layLand(group, land, theme.ground, E, back) : bareLand(theme.ground, E);
      for (const [x, wy, z] of landLife.water) water.push(new Vector3(x, wy, z));
    }
    if (theme.raise) {
      const castle = siegeCastle(E, theme.raise);
      group.add(castle.group);
      perches.push(...castle.perches);
    }
  } else if (theme.decor === 'dune_sea') {
    // Open desert: red buttes on the skyline, saguaro cacti, the bleached bones of something
    // big, a palm oasis to one side and sunbaked rocks. No walls and no fire.
    const rock = new MeshStandardMaterial({ color: '#b0583a', roughness: 0.95, metalness: 0 });
    const rockPale = new MeshStandardMaterial({ color: '#cf7a4e', roughness: 0.95, metalness: 0 });
    const butte = new CylinderGeometry(1, 1.25, 1, 7);
    for (const [x, z, r, h] of [
      [-10, -15, 2.6, 3.6],
      [-3, -17, 2.2, 5],
      [4, -14.5, 2.6, 3.2],
      [10, -16, 2, 4.4],
      [-15, -8, 2.2, 2.8],
    ] as const) {
      shape(butte, rock, x, h / 2 - 0.2, z).scale.set(r, h, r * 0.85);
      shape(butte, rockPale, x, h + 0.05 - 0.2, z).scale.set(r * 0.82, 0.5, r * 0.7);
    }
    const cactusMat = new MeshStandardMaterial({ color: '#4f7a3a', roughness: 0.8, metalness: 0 });
    const arm = new CylinderGeometry(0.08, 0.09, 1, 8);
    const cactus = (x: number, z: number, h: number): void => {
      shape(arm, cactusMat, x, -0.12 + h / 2, z).scale.set(1.3, h, 1.3);
      for (const [side, y, up] of [
        [1, 0.45, 0.4],
        [-1, 0.6, 0.3],
      ] as const) {
        const stub = shape(arm, cactusMat, x + side * 0.16, -0.12 + y * h, z);
        stub.scale.set(1, 0.3, 1);
        stub.rotation.z = Math.PI / 2;
        shape(arm, cactusMat, x + side * 0.28, -0.12 + y * h + (up * h) / 2, z).scale.set(1, up * h, 1);
      }
    };
    cactus(-(o + 0.9), -(E - 1.0), 1.5);
    cactus(o + 1.2, 1.4, 1.2);
    cactus(-(o + 1.6), 2.6, 0.9);
    cactus(3.2, wallZ - 0.4, 1.7);
    // A great ribcage half in the sand, and its skull.
    const bone = new MeshStandardMaterial({ color: '#f2e8d4', roughness: 0.7, metalness: 0 });
    const rib = new TorusGeometry(0.7, 0.05, 5, 12, Math.PI);
    for (let k = 0; k < 5; k++) {
      const r = shape(rib, bone, o + 0.9 - k * 0.0, -0.12, -(E - 1.4) + k * 0.32);
      r.scale.setScalar(1 - Math.abs(k - 2) * 0.12);
      r.rotation.y = 0.15;
    }
    const spine = new CylinderGeometry(0.05, 0.05, 1.7, 5);
    shape(spine, bone, o + 0.9, 0.55, -(E - 2.05)).rotation.x = Math.PI / 2;
    const skull = new DodecahedronGeometry(0.22, 0);
    shape(skull, bone, o + 0.9, 0.02, -(E - 0.9)).scale.set(1, 0.8, 1.4);
    // An oasis: a pool, reeds of grass and leaning palms.
    const water = new MeshStandardMaterial({ color: '#2f7a8a', roughness: 0.15, metalness: 0.2 });
    shape(new CylinderGeometry(1, 1, 0.03, 20), water, -(o + 1.6), -0.1, -(E - 0.2), false).scale.set(
      1.3,
      1,
      1,
    );
    const trunkMat = new MeshStandardMaterial({ color: '#8a6440', roughness: 0.9, metalness: 0 });
    const frondMat = new MeshStandardMaterial({ color: '#3f7a32', roughness: 0.8, metalness: 0 });
    const trunk = new CylinderGeometry(0.07, 0.11, 1, 6);
    const frond = new BoxGeometry(0.9, 0.02, 0.22);
    const palm = (x: number, z: number, h: number, lean: number): void => {
      const tr = shape(trunk, trunkMat, x + lean * h * 0.25, -0.12 + h / 2, z);
      tr.scale.set(1, h, 1);
      tr.rotation.z = -lean * 0.5;
      const tx = x + lean * h * 0.5;
      const ty = -0.12 + h;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const f = shape(frond, frondMat, tx + Math.cos(a) * 0.4, ty - 0.08, z + Math.sin(a) * 0.4);
        f.rotation.set(0, -a, -0.45, 'YXZ');
      }
    };
    palm(-(o + 2.6), -(E - 0.6), 2.4, 0.4);
    palm(-(o + 1.1), -(E + 0.9), 2.0, -0.3);
    palm(-(o + 2.2), -(E - 2.0), 1.7, 0.2);
    const boulder = new DodecahedronGeometry(0.4, 0);
    shape(boulder, rockPale, o + 0.5, 0.0, E - 0.6).scale.set(1.1, 0.6, 0.9);
    shape(boulder, rock, -(o + 0.4), -0.02, 0.6).scale.set(0.8, 0.5, 1);
  }

  return { group: mergeArena(group), flames, smoke, perches, water, ...(landLife ? { land: landLife } : {}) };
}

function topOf(o: Object3D | undefined): number {
  if (!o) return 0;
  return new Box3().setFromObject(o).max.y;
}

/**
 * The arena never moves: merge its few hundred meshes into one per material and shadow role, the
 * tints written into the vertices. A battle frame drew each tile, wall and prop on its own, which
 * kept the CPU busy with three.js's per object work (spec 0018).
 */
export function mergeArena(src: Group): Group {
  src.updateMatrixWorld(true);
  const sets = new Map<string, { mat: Material; cast: boolean; geos: BufferGeometry[]; meshes: Mesh[] }>();
  // Anything the merge can't take (a mesh with several materials, a hidden one) stays as it is.
  const keep: Mesh[] = [];
  src.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    if (Array.isArray(o.material) || !o.visible) {
      keep.push(o as Mesh);
      return;
    }
    const mat = o.material as Material;
    const key = `${mat.uuid}:${o.castShadow ? 1 : 0}`;
    let set = sets.get(key);
    if (!set) {
      set = { mat, cast: o.castShadow, geos: [], meshes: [] };
      sets.set(key, set);
    }
    const g = (o.geometry as BufferGeometry).clone();
    // A piece built with its own vertex colours (the land) keeps them, under its tint.
    const own = (o.userData as { keepColors?: boolean }).keepColors ? g.getAttribute('color') : undefined;
    for (const name of Object.keys(g.attributes))
      if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    const n = g.getAttribute('position').count;
    if (!g.getAttribute('uv')) g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2));
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.index) g.setIndex([...Array(n).keys()]);
    g.applyMatrix4(o.matrixWorld);
    // A mirrored piece turns its triangles inside out once its transform is baked in: flip them back.
    if (o.matrixWorld.determinant() < 0 && g.index) {
      const idx = g.index;
      for (let i = 0; i < idx.count; i += 3) {
        const b = idx.getX(i + 1);
        idx.setX(i + 1, idx.getX(i + 2));
        idx.setX(i + 2, b);
      }
    }
    const tint = (o.userData as { tint?: Color }).tint ?? new Color(1, 1, 1);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      col[i * 3] = tint.r * (own ? own.getX(i) : 1);
      col[i * 3 + 1] = tint.g * (own ? own.getY(i) : 1);
      col[i * 3 + 2] = tint.b * (own ? own.getZ(i) : 1);
    }
    g.setAttribute('color', new BufferAttribute(col, 3));
    set.geos.push(g);
    set.meshes.push(o as Mesh);
  });
  const out = new Group();
  out.name = 'arena';
  for (const set of sets.values()) {
    const geo = mergeGeometries(set.geos);
    for (const g of set.geos) g.dispose();
    if (!geo) {
      // Pieces whose attributes can't be merged are kept as they were.
      keep.push(...set.meshes);
      continue;
    }
    const mat = set.mat.clone() as MeshStandardMaterial;
    mat.vertexColors = true;
    const mesh = new Mesh(geo, mat);
    mesh.castShadow = set.cast;
    mesh.receiveShadow = true;
    out.add(mesh);
  }
  for (const m of keep) {
    m.updateMatrixWorld(true);
    out.attach(m);
  }
  return out;
}
