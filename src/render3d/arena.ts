/**
 * The battle arena, built from KayKit Dungeon Remastered pieces (CC0, kaylousberg.com): a tiled
 * stone board, a surrounding floor, an arched back wall with banners and mounted torches, pillars,
 * and props (barrels, crates, weapon racks). Returns the group plus flame anchor points so the
 * view can add flickering lights and fire particles.
 */
import {
  Box3,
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
}

/** KayKit dungeon units: a small floor tile is 2 wide; our board cell is 1. */
const S = 0.5;

export async function buildArena(): Promise<Arena> {
  const gltfs = await preloadArena();
  const group = new Group();
  const flames: Vector3[] = [];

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

  // The board: one small tile per cell, alternating shades; the enemy half slightly warmer.
  const light = new Color(0.74, 0.7, 0.64);
  const darkT = new Color(0.6, 0.56, 0.51);
  const warm = new Color(0.8, 0.64, 0.56);
  const warmDark = new Color(0.66, 0.51, 0.45);
  const tileTop = topOf(gltfs.get('floor_tile_small')?.scene) * S;
  for (let y = 0; y < BOARD_H; y++)
    for (let x = 0; x < BOARD_W; x++) {
      const enemy = y < BOARD_H / 2;
      const alt = (x + y) % 2 === 0;
      const tint = enemy ? (alt ? warm : warmDark) : alt ? light : darkT;
      place(
        'floor_tile_small',
        x - (BOARD_W - 1) / 2,
        0.06 - tileTop,
        y - (BOARD_H - 1) / 2,
        0,
        S * 0.985,
        tint,
      );
    }

  // Everything around the board is laid out from its half-extent, so the arena follows the
  // board size: E is the distance from the centre to the board's edge.
  const E = Math.max(BOARD_W, BOARD_H) / 2;

  // Surrounding floor, a step below the board.
  const outer = new Color(0.4, 0.36, 0.32);
  const span = Math.ceil((E + 3) / 2);
  for (let gx = -span; gx <= span; gx++)
    for (let gz = -span + 1; gz <= span - 1; gz++) {
      const x = gx * 2;
      const z = gz * 2;
      const underBoard = Math.abs(x) <= E && Math.abs(z) <= E;
      const rocky = !underBoard && (gx * 7 + gz * 3) % 5 === 0;
      place(rocky ? 'floor_tile_large_rocks' : 'floor_tile_large', x, -0.12, z, 0, S, outer);
    }

  // Back wall with arches, pillars, banners and mounted torches.
  const wallZ = -(E + 1.6);
  const wallTint = new Color(0.55, 0.5, 0.46);
  for (let i = -span; i <= span; i++) {
    const x = i * 2;
    place(i % 2 === 0 ? 'wall_arched' : 'wall', x, -0.12, wallZ, 0, S, wallTint);
  }
  const torchXs = [-(E + 1), -1, E - 1];
  for (const x of torchXs) place('wall_pillar', x, -0.12, wallZ + 0.1, 0, S, wallTint);
  place('banner_shield_red', -3, 0.25, wallZ + 0.42, 0, S * 0.9);
  place('banner_shield_blue', 3, 0.25, wallZ + 0.42, 0, S * 0.9);
  place('banner_patternA_red', -1, 0.35, wallZ + 0.4, 0, S * 0.85);
  place('banner_patternA_blue', 1, 0.35, wallZ + 0.4, 0, S * 0.85);
  for (const x of torchXs) {
    const torchTop = 1.38;
    place('torch_mounted', x, 0.75, wallZ + 0.55, 0, S);
    flames.push(new Vector3(x, torchTop, wallZ + 0.8));
  }

  // Side walls framing the arena.
  const sideX = E + 3.2;
  for (const side of [-1, 1]) {
    for (let k = 0; k < span + 1; k++)
      place('wall', side * sideX, -0.12, wallZ + 1 + k * 2, Math.PI / 2, S, wallTint);
    place('pillar_decorated', side * (sideX - 0.4), -0.12, wallZ + 0.2, 0, S * 0.8, wallTint);
  }

  // Standing torches at the board corners.
  const c = E + 0.75;
  for (const [x, z] of [
    [-c, -(E + 0.6)],
    [c, -(E + 0.6)],
    [-c, E + 0.5],
    [c, E + 0.5],
  ] as const) {
    place('torch_lit', x, -0.12, z, 0, S * 1.1);
    flames.push(new Vector3(x, 0.62, z));
  }

  // Props, just outside the board.
  const o = E + 1.2;
  place('barrel_large', -(o + 0.2), -0.12, -(E - 0.7), 0.4, S * 0.7);
  place('crates_stacked', o + 0.4, -0.12, -(E - 0.9), -0.3, S * 0.7);
  place('keg_decorated', o + 0.3, -0.12, 0.4, Math.PI / 2, S * 0.6);
  place('sword_shield', -(o + 1.3), 0.15, -1.2, Math.PI / 2, S * 0.7);
  place('rubble_half', -(o + 0.6), -0.12, 2.2, 0.8, S * 0.45);
  place('barrel_large', o, -0.12, E - 1.4, 1.1, S * 0.6);
  place('candle_triple', -(E + 0.4), -0.12, E + 0.9, 0, S);
  place('candle_triple', E + 0.4, -0.12, E + 0.9, 0, S);

  return { group: mergeArena(group), flames };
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
      col[i * 3] = tint.r;
      col[i * 3 + 1] = tint.g;
      col[i * 3 + 2] = tint.b;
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
