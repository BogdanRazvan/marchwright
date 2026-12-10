/**
 * Loads the CC0 KayKit character models once (and the extra weapons and the horse), then builds
 * per-unit instances: a skinned clone with only the unit's props visible, its outfit recoloured
 * to the faction hue, normalised to a standard height, seated on its mount if it rides, plus an
 * AnimationMixer and the clips it needs.
 */
import {
  AnimationMixer,
  BackSide,
  Box3,
  BufferAttribute,
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  type BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SkinnedMesh,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type AnimationClip,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import {
  BODIES,
  BODY_PROPS,
  EXTRA_PROPS,
  type ExtraProp,
  extraProp,
  SEAT_CLIP,
  type Body,
  type Look3D,
  type Mount,
} from '../art/look3d';
import { buildFigure, figurePose, standOnGround } from './figure';
import { buildForged, forgedClipDuration, prebakeForged } from './forge';
import type { MachineId } from '../forge/machines/types';
import { buildMachine, machineClipDuration } from './machines';
import {
  buildHumanRig,
  humanClipDuration,
  humanMask,
  preloadHumans,
  SKIN_MEAN,
  type HumanMaterialData,
} from './humans';
import type { Figure } from '../art/figure';
import type { HumanLook } from '../art/human';
import { INK, INK_GLSL } from './ink';
import { atlasColour, rgbToHsl, type Palette } from './palette';
import { dressHorse, SADDLE_BONE } from './horse';
import { figureMesh, MountRig, nodeName, seated, seatTracks } from './mount';

const MODEL_URL = (body: Body): string => `${import.meta.env.BASE_URL}models/kaykit/${body}.glb`;
const PROP_URL = (file: string): string => `${import.meta.env.BASE_URL}models/kaykit-weapons/${file}.glb`;
const MOUNT_URL: Readonly<Record<Mount['animal'], string>> = {
  Horse: `${import.meta.env.BASE_URL}models/quaternius/Horse.glb`,
};

const gltfs = new Map<Body, Promise<GLTF>>();
const loader = new GLTFLoader();

const loaded = new Map<Body, GLTF>();

export function loadBody(body: Body): Promise<GLTF> {
  let p = gltfs.get(body);
  if (!p) {
    p = loader.loadAsync(MODEL_URL(body)).then((g) => {
      // Scale tracks are all the identity (but for an unused spawn clip): drop them, so the bone
      // proportions a figure sets (spec 0016) stay put under every clip.
      for (const c of g.animations) c.tracks = c.tracks.filter((t) => !t.name.endsWith('.scale'));
      loaded.set(body, g);
      return g;
    });
    gltfs.set(body, p);
    // A failed download may be tried again.
    p.catch(() => gltfs.delete(body));
  }
  return p;
}

/** Length in seconds of a body's clip (0 if the body isn't loaded or has no such clip). */
export function clipDuration(body: Body, clip: string, look?: Look3D): number {
  if (look?.machine) return machineClipDuration(look.machine, look.clips, clip);
  if (sculptOn && look?.sculpt && look.human && !look.mount)
    return forgedClipDuration(look.props, look.clips, clip);
  if (look?.human && !look.mount) return humanClipDuration(look.human, look.clips, clip);
  return loaded.get(body)?.animations.find((a) => a.name === clip)?.duration ?? 0;
}

export function isLoaded(body: Body): boolean {
  return loaded.has(body);
}

/** Extra prop and mount files, by URL. */
const extras = new Map<string, Promise<GLTF>>();
const extrasLoaded = new Map<string, GLTF>();

function loadExtra(url: string): Promise<GLTF> {
  let p = extras.get(url);
  if (!p) {
    p = loader.loadAsync(url).then((g) => {
      extrasLoaded.set(url, g);
      return g;
    });
    extras.set(url, p);
    p.catch(() => extras.delete(url));
  }
  return p;
}

const EXTRA_URLS: readonly string[] = [
  ...new Set(
    Object.values(EXTRA_PROPS).flatMap((p: ExtraProp) => ('file' in p && p.file ? [PROP_URL(p.file)] : [])),
  ),
  ...Object.values(MOUNT_URL),
];

/** Preload the given bodies (all by default), plus the extra weapons and the mounts (small). */
export function preloadBodies(bodies: readonly Body[] = BODIES): Promise<void> {
  return Promise.all([...bodies.map(loadBody), ...EXTRA_URLS.map(loadExtra), preloadHumans()]).then(
    () => undefined,
  );
}

// ------------------------------------------------------------------------- recolour

const recolored = new Map<string, Texture>();

/**
 * KayKit textures are small colour-swatch atlases. Recolour the clothing swatches (saturated,
 * not skin-like): warm cloth to the main hue, cool cloth (blues, purples, teals) to the accent
 * hue, at the unit's tone; optionally gild the steel. Skin, wood and dark leather keep their tones.
 */
function recolor(map: Texture, p: Palette): Texture {
  const key = `${map.uuid}:${p.hue}:${p.accent}:${p.tone}:${p.gild}:${p.skin}:${p.grim}`;
  const cached = recolored.get(key);
  if (cached) return cached;
  const tex = mapColours(map, (r, gg, b) => atlasColour(r, gg, b, p));
  tex.colorSpace = SRGBColorSpace;
  recolored.set(key, tex);
  return tex;
}

/** Texture atlases are worked on at this size: plenty for flat colour swatches, and a library of
 * about 150 portraits recolours one atlas each (spec 0018). */
const WORK_SIZE = 256;

/** A texture as a palette: its distinct colours, and for every pixel the index of its colour. */
interface Indexed {
  readonly width: number;
  readonly height: number;
  /** RGBA pixels of the source (alpha is kept as is). */
  readonly rgba: Uint8ClampedArray;
  /** Distinct colours, 0xRRGGBB. */
  readonly colours: readonly number[];
  /** Per pixel, an index into `colours`. */
  readonly index: Uint32Array;
}
const sources = new Map<string, Indexed>();

/** The texture at WORK_SIZE (nearest-neighbour, so swatch edges stay crisp), indexed once. */
function sourcePixels(map: Texture): Indexed | null {
  const cached = sources.get(map.uuid);
  if (cached) return cached;
  const img = map.image as CanvasImageSource & { width: number; height: number };
  const size = Math.min(WORK_SIZE, img.width);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0, size, size);
  const rgba = g.getImageData(0, 0, size, size).data;
  const index = new Uint32Array(size * size);
  const colours: number[] = [];
  const seen = new Map<number, number>();
  for (let p = 0, i = 0; p < index.length; p++, i += 4) {
    const k = ((rgba[i] ?? 0) << 16) | ((rgba[i + 1] ?? 0) << 8) | (rgba[i + 2] ?? 0);
    let c = seen.get(k);
    if (c === undefined) {
      c = colours.length;
      colours.push(k);
      seen.set(k, c);
    }
    index[p] = c;
  }
  const out: Indexed = { width: size, height: size, rgba, colours, index };
  sources.set(map.uuid, out);
  return out;
}

/**
 * Build a new texture by mapping each distinct colour once (atlases hold a few hundred), then
 * writing every pixel through the precomputed index. `fn` returns null to keep a colour.
 */
function mapColours(
  map: Texture,
  fn: (r: number, g: number, b: number) => [number, number, number] | null,
): CanvasTexture {
  const src = sourcePixels(map);
  const canvas = document.createElement('canvas');
  if (!src) return new CanvasTexture(canvas);
  canvas.width = src.width;
  canvas.height = src.height;
  const lut = new Uint8ClampedArray(src.colours.length * 3);
  src.colours.forEach((k, c) => {
    const r = (k >> 16) & 255;
    const g = (k >> 8) & 255;
    const b = k & 255;
    const m = fn(r, g, b);
    lut[c * 3] = m ? Math.round(m[0] * 255) : r;
    lut[c * 3 + 1] = m ? Math.round(m[1] * 255) : g;
    lut[c * 3 + 2] = m ? Math.round(m[2] * 255) : b;
  });
  const px = new Uint8ClampedArray(src.rgba);
  const idx = src.index;
  for (let p = 0, i = 0; p < idx.length; p++, i += 4) {
    const c = (idx[p] ?? 0) * 3;
    px[i] = lut[c] ?? 0;
    px[i + 1] = lut[c + 1] ?? 0;
    px[i + 2] = lut[c + 2] ?? 0;
  }
  canvas.getContext('2d')?.putImageData(new ImageData(px, src.width, src.height), 0, 0);
  const tex = new CanvasTexture(canvas);
  tex.flipY = map.flipY;
  tex.magFilter = map.magFilter;
  tex.minFilter = map.minFilter;
  return tex;
}

// ------------------------------------------------------------------------- surfaces

const surfaces = new Map<string, Texture>();

/**
 * Derive a roughness (green) / metalness (blue) map from a KayKit colour atlas: grey and gold
 * swatches become polished metal, everything else (cloth, leather, skin, wood) stays rough.
 * Built from the original texture so recolouring never turns cloth into metal.
 */
function surfaceMap(map: Texture, key: string): Texture {
  const cached = surfaces.get(key);
  if (cached) return cached;
  const tex = mapColours(map, (r, g, b) => {
    const [h, sat, l] = rgbToHsl(r / 255, g / 255, b / 255);
    const steel = sat < 0.16 && l > 0.32 && l < 0.92;
    const gold = h >= 36 && h <= 58 && sat > 0.45 && l > 0.38 && l < 0.75;
    const leather = h >= 10 && h <= 40 && l < 0.35;
    const metal = steel ? 0.55 : gold ? 0.7 : 0;
    const rough = steel || gold ? 0.36 : leather ? 0.62 : 0.86;
    return [1, rough, metal];
  });
  surfaces.set(key, tex);
  return tex;
}

// ------------------------------------------------------------------------- instances

export interface UnitModel {
  readonly root: Object3D;
  readonly mixer: AnimationMixer;
  readonly clips: ReadonlyMap<string, AnimationClip>;
  /** Height in world units after scaling. */
  readonly height: number;
  /** Materials owned by this instance (for hit flashes / tints). */
  readonly materials: readonly MeshStandardMaterial[];
  /** Shader inputs shared by every material of this instance (hit glow, dissolve). */
  readonly shading: UnitShading;
  /** The horse's actions, if the unit rides. */
  readonly mount: MountRig | null;
  /** Call right after each mixer update: puts the figure's own posture (its hunch) on the clip pose. */
  readonly pose: () => void;
  /** Call before a mixer update or a clip change: takes the posture back off. */
  readonly unpose: () => void;
  /**
   * A machine (spec 0047): its root never turns, banks, bobs or squashes; the battle turns only its
   * top, through `aim`.
   */
  readonly rigid?: boolean;
  /** Turn a machine's top to this yaw (radians); its base keeps the yaw of the first call. */
  readonly aim?: (yaw: number) => void;
  /** The larger of its width and height (world units), for framing a wide machine; else its height. */
  readonly frame?: number;
}

/**
 * Per-unit shader inputs. One object per instance, referenced by all of its materials and outline
 * shells, so a hit or a death is one write per frame, never a recompile.
 */
export interface UnitShading {
  /** Glow on the struck side: colour, strength (0 = off) and the view-space direction toward the blow. */
  readonly hitColor: { value: Color };
  readonly hitAmt: { value: number };
  readonly hitDir: { value: Vector3 };
  /** 0 = whole, 1 = gone; the dissolving edge glows in `edgeColor`. */
  readonly dissolve: { value: number };
  readonly edgeColor: { value: Color };
  /** Ink hatching on (1) or off (0): the pixel look (spec 0025) turns it off per battle view. */
  readonly hatch: { value: number };
}

function createShading(): UnitShading {
  return {
    hitColor: { value: new Color('#ffffff') },
    hitAmt: { value: 0 },
    hitDir: { value: new Vector3(0, 0, 1) },
    dissolve: { value: 0 },
    edgeColor: { value: new Color('#ffd36a') },
    hatch: { value: 1 },
  };
}

/** Standard character height in world units (one board cell = 1). */
export const BASE_HEIGHT = 1.0;

/** A horse's length nose to tail, in board cells, for a rider of standard height. */
export const HORSE_LENGTH = 1.45;
/**
 * The horse squashed to a sturdy, chibi build to stand beside the KayKit figures: lower (shorter
 * legs and neck), broader and a little shorter. Its rider follows the saddle without the squash.
 */
const HORSE_BUILD = { across: 1.2, up: 0.82, along: 0.92 } as const;
/** How high a seated rider's hips sit above the saddle's top, in cells per standard height. */
const HIPS_ABOVE_SEAT = 0.05;
/** Counts mounts built, to vary their idles until a battle reseeds them by unit id. */
let mounted = 0;
/** A rider is a little smaller than the same figure on foot, so the pair keeps to its cell. */
export const RIDER_SCALE = 0.85;

/**
 * Gear the body doesn't carry itself (every KayKit character shares one rig): copy the prop from
 * whichever loaded body has it and hang it on the same-named bone.
 */
function borrowProps(root: Object3D, look: Look3D): void {
  const have = new Set<string>();
  root.traverse((o) => have.add(o.name));
  for (const name of look.props) {
    if (have.has(name)) continue;
    for (const g of loaded.values()) {
      const src = g.scene.getObjectByName(name);
      const bone = src?.parent ? root.getObjectByName(src.parent.name) : undefined;
      if (!src || !bone) continue;
      const copy = src.clone(true);
      copy.visible = true;
      bone.add(copy);
      break;
    }
  }
}

/**
 * Gear from the extra weapons (see `EXTRA_PROPS`): a copy of the file's mesh, named after the prop
 * (so the battle view finds a spear as a weapon), hung on its bone.
 */
function attachExtraProps(root: Object3D, look: Look3D): void {
  for (const name of look.props) {
    const spec = extraProp(name);
    const bone = spec ? root.getObjectByName(nodeName(spec.bone)) : undefined;
    if (!spec || !bone) continue;
    if (spec.shape) {
      // Gear built from a shape (a jingasa): one mesh, dressed with the rest of the figure.
      const s = spec.shape;
      if (s.kind === 'shovel') {
        // A haft along the hand's up axis, a T grip below the hand, a flat blade at the far end.
        const wood = new MeshStandardMaterial({ color: s.wood, roughness: 0.8, metalness: 0 });
        const steel = new MeshStandardMaterial({ color: s.steel, roughness: 0.45, metalness: 0.6 });
        const shovel = new Group();
        const haft = new Mesh(new CylinderGeometry(0.045, 0.045, 2.2, 8), wood);
        haft.position.y = 0.5;
        const grip = new Mesh(new BoxGeometry(0.3, 0.07, 0.07), wood);
        grip.position.y = -0.6;
        const blade = new Mesh(new BoxGeometry(0.42, 0.55, 0.04), steel);
        blade.position.y = 1.85;
        shovel.add(haft, grip, blade);
        shovel.name = name;
        shovel.traverse((o) => {
          if (o instanceof Mesh) o.name = name;
        });
        shovel.position.set(...spec.position);
        shovel.rotation.set(...spec.rotation);
        shovel.scale.setScalar(spec.scale);
        bone.add(shovel);
        continue;
      }
      const hat = new Mesh(
        new ConeGeometry(s.radius, s.height, 20, 1, false),
        new MeshStandardMaterial({ color: s.color, roughness: 0.55, metalness: 0.15 }),
      );
      hat.name = name;
      hat.position.set(...spec.position);
      hat.rotation.set(...spec.rotation);
      hat.scale.setScalar(spec.scale);
      bone.add(hat);
      continue;
    }
    if (spec.fromBody) {
      // Borrowed from another body's model: its own transform on the shared rig's bone.
      const src = loaded.get(spec.fromBody.body)?.scene.getObjectByName(spec.fromBody.node);
      if (!src) continue;
      const piece = src.clone(true);
      piece.name = name;
      piece.traverse((o) => {
        if (o instanceof Mesh) o.name = name;
      });
      piece.visible = true;
      bone.add(piece);
      continue;
    }
    const g = spec.file ? extrasLoaded.get(PROP_URL(spec.file)) : undefined;
    if (!g) continue;
    const copy = g.scene.clone(true);
    copy.name = name;
    copy.traverse((o) => {
      if (o instanceof Mesh) o.name = name;
    });
    copy.position.set(...spec.position);
    copy.rotation.set(...spec.rotation);
    copy.scale.setScalar(spec.scale);
    bone.add(copy);
  }
}

/**
 * Per material: a clone with the unit's colours, surfaces, rim light and battle feedback. A material
 * is dressed separately for skinned and rigid meshes: KayKit bodies and the props they
 * hold share one atlas material, and one material drawn both ways makes three.js pick its shader
 * program again for every object, every frame.
 */
type Dress = (m: Material, skinned: boolean) => MeshStandardMaterial;

/** Shader settings for a model that is not a KayKit figure (see addRimLight). */
interface DressOptions {
  readonly objScale?: number;
  readonly ground?: number;
  /** Painted textures (the human kit): no metal and roughness read from the colours. */
  readonly plain?: boolean;
}

function dresser(
  look: Look3D,
  shading: UnitShading,
  materials: MeshStandardMaterial[],
  options: DressOptions = {},
): Dress {
  const matCache = new Map<Material, MeshStandardMaterial>();
  const skinCache = new Map<Material, MeshStandardMaterial>();
  return (m, skinned) => {
    const cache = skinned ? skinCache : matCache;
    let mm = cache.get(m);
    if (mm) return mm;
    mm = (m as MeshStandardMaterial).clone();
    const original = mm.map;
    const figure = look.figure;
    const skin = figure && figure.head !== 'own' ? figure.head.skin : null;
    const recolouring = look.hue !== null || look.accentHue !== null || look.gild || figure !== null;
    if (mm.map && recolouring && mm.name !== 'Glow')
      mm.map = recolor(mm.map, {
        hue: look.hue,
        accent: look.accentHue,
        tone: look.tone,
        gild: look.gild,
        skin,
        grim: figure !== null,
      });
    if (mm.map && mm.name !== 'Glow' && !options.plain) {
      // Physically based surfaces: metal swatches reflect the arena, cloth stays matte.
      const pbr = surfaceMap(original ?? mm.map, (original ?? mm.map).uuid);
      mm.roughnessMap = pbr;
      mm.metalnessMap = pbr;
      mm.roughness = 1;
      mm.metalness = 1;
      mm.envMapIntensity = 2.2;
    }
    // A human's painted textures already glow faintly (their own lift, humans.ts): keep it.
    if ((look.stars >= 4 || look.boss) && mm.name !== 'Glow' && !mm.emissiveMap) {
      mm.emissive.set(look.color);
      mm.emissiveIntensity = 0.08;
    }
    addRimLight(mm, look.stars >= 3 ? look.color : '#ffe2b0', look.stars >= 3 ? 0.45 : 0.1, shading, options);
    cache.set(m, mm);
    materials.push(mm);
    return mm;
  };
}

/** Dress every mesh under `root`: baked creases, shadows, and the unit's materials. */
function dressMeshes(root: Object3D, dress: Dress): void {
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    bakeCavity(o.geometry as BufferGeometry);
    o.castShadow = true;
    o.receiveShadow = false;
    const src = o.material as Material | Material[];
    const skinned = o instanceof SkinnedMesh;
    o.material = Array.isArray(src) ? src.map((m) => dress(m, skinned)) : dress(src, skinned);
  });
}

/** A KayKit prop by name (a body's own gear, or an extra weapon file), for the human kit's hands. */
function findProp(name: string): Object3D | null {
  const extra = extraProp(name);
  if (extra?.file) return extrasLoaded.get(PROP_URL(extra.file))?.scene ?? null;
  for (const g of loaded.values()) {
    const o = g.scene.getObjectByName(name);
    if (o) return o;
  }
  return null;
}

/** A human unit from the CC0 Quaternius kit (spec 0021): shaded, outlined and sized like the rest. */
function createHumanModel(look: Look3D, hl: HumanLook): UnitModel {
  const { root, clips, pose, unpose } = buildHumanRig(hl, look.clips, findProp);
  // Painted, artist-made textures read best lit plainly: no ink bands or hatching on people.
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    for (const m of Array.isArray(o.material) ? (o.material as Material[]) : [o.material as Material])
      (m.userData as { noInk?: boolean }).noInk = true;
  });
  const box = skinnedBox(root, (o) => o instanceof SkinnedMesh && shown(o, root));
  const h = Math.max(0.01, box.max.y - box.min.y);
  const materials: MeshStandardMaterial[] = [];
  const shading = createShading();
  dressMeshes(
    root,
    dresser({ ...look, hue: null, accentHue: null, gild: false, figure: null }, shading, materials, {
      plain: true,
      objScale: 1.3,
    }),
  );
  // The figure's own height and width (its build), over the unit's size.
  const k = (BASE_HEIGHT / h) * look.scale;
  // Uniform, so limbs and gear never shear as they swing (width lives in the spine bones).
  root.scale.setScalar(k * hl.shape.height);
  // Adult heads are small: a fine line (the chibi line would swallow the face), none on eyes and brows.
  root.traverse((o) => {
    if (o instanceof Mesh && /Eyes|Eyebrows|Brows/.test(o.name))
      (o.userData as { noInk?: boolean }).noInk = true;
  });
  addOutlines(root, shading, 0.3);
  return {
    root,
    mixer: new AnimationMixer(root),
    clips,
    height: BASE_HEIGHT * look.scale * hl.shape.height,
    materials,
    shading,
    mount: null,
    pose,
    unpose,
  };
}

/** The forged figures' look (spec 0024): self glow and outline weight. */
const FORGE_SELF_LIGHT = 0.16;
const FORGE_OUTLINE = 0.45;
/** Off draws the pilot units on the Quaternius kit again (for side-by-side comparison shots). */
let sculptOn = true;
export function setSculpt(on: boolean): void {
  sculptOn = on;
}

/** A unit forged by Marchwright's own character engine (spec 0024): its own mesh, skeleton and motion. */
function createForgeModel(look: Look3D, hl: HumanLook, id: string, figure: Figure): UnitModel {
  const { root, clips, height } = buildForged({
    id,
    figure,
    human: hl,
    props: look.props,
    clips: look.clips,
  });
  for (const m of root.children)
    if (m instanceof SkinnedMesh)
      for (const mat of m.material as Material[])
        // Painted vertex colour: no ink hatching (it muddies it), a faint glow so shadows keep their colour.
        (mat.userData as { noInk?: boolean; mwSelf?: number }) = { noInk: true, mwSelf: FORGE_SELF_LIGHT };
  const materials: MeshStandardMaterial[] = [];
  const shading = createShading();
  dressMeshes(
    root,
    dresser({ ...look, hue: null, accentHue: null, gild: false, figure: null }, shading, materials, {
      plain: true,
    }),
  );
  root.scale.setScalar((BASE_HEIGHT / height) * look.scale);
  addOutlines(root, shading, FORGE_OUTLINE);
  return {
    root,
    mixer: new AnimationMixer(root),
    clips,
    height: BASE_HEIGHT * look.scale,
    materials,
    shading,
    mount: null,
    pose: noPose,
    unpose: noPose,
  };
}

/** A machine (spec 0047): the forge's machine rig, dressed like a forged figure. */
function createMachineModel(look: Look3D, id: MachineId): UnitModel {
  const { root, clips, height, frame, aim } = buildMachine(id, look.clips);
  root.traverse((o) => {
    if (o instanceof Mesh)
      for (const mat of o.material as Material[])
        (mat.userData as { noInk?: boolean; mwSelf?: number }) = { noInk: true, mwSelf: FORGE_SELF_LIGHT };
  });
  const materials: MeshStandardMaterial[] = [];
  const shading = createShading();
  dressMeshes(
    root,
    dresser({ ...look, hue: null, accentHue: null, gild: false, figure: null }, shading, materials, {
      plain: true,
    }),
  );
  addOutlines(root, shading, FORGE_OUTLINE);
  return {
    root,
    mixer: new AnimationMixer(root),
    clips,
    height,
    materials,
    shading,
    mount: null,
    pose: noPose,
    unpose: noPose,
    rigid: true,
    aim,
    frame,
  };
}

/** Bake the sculpted figures among these looks in a worker, ahead of the first fight that shows them. */
export function prebakeSculpted(looks: readonly Look3D[]): void {
  prebakeForged(
    looks.flatMap((l) =>
      l.sculpt && l.human && l.figure && !l.mount
        ? [{ id: l.sculpt, figure: l.figure, human: l.human, props: l.props, clips: l.clips }]
        : [],
    ),
  );
}

/** Build a unit instance. Its body (and any body it borrows gear from) must be loaded. */
export function createUnitModel(look: Look3D): UnitModel {
  // Machines have no other body: drawn by the forge whatever the sculpt toggle says.
  if (look.machine) return createMachineModel(look, look.machine);
  if (sculptOn && look.sculpt && look.human && look.figure && !look.mount)
    return createForgeModel(look, look.human, look.sculpt, look.figure);
  if (look.human && !look.mount) return createHumanModel(look, look.human);
  const gltf = loaded.get(look.body);
  if (!gltf) throw new Error(`model ${look.body} not loaded`);
  const rider = cloneSkinned(gltf.scene);
  borrowProps(rider, look);
  const show = new Set(look.props);
  const optional = new Set(BODY_PROPS[look.body]);
  rider.traverse((o) => {
    if (optional.has(o.name)) o.visible = show.has(o.name);
  });
  if (look.figure) {
    buildFigure(rider, look.body, look.figure, loaded);
    standOnGround(
      rider,
      gltf.animations.find((c) => c.name === look.clips.idle),
    );
  }
  // Normalise to the standard height, then apply the look's height (from the character file).
  // Measured before the extra weapons go on, so a long spear never shrinks its bearer. A figure
  // is measured as posed by its bones (its proportions), bodies and headgear only.
  const box = look.figure
    ? skinnedBox(rider, (o) => figureMesh(o) && shown(o, rider))
    : new Box3().setFromObject(rider);
  const h = Math.max(0.01, box.max.y - box.min.y);
  const s = (BASE_HEIGHT / h) * look.scale * (look.mount ? RIDER_SCALE : 1);
  attachExtraProps(rider, look);
  const materials: MeshStandardMaterial[] = [];
  const shading = createShading();
  dressMeshes(rider, dresser(look, shading, materials));
  rider.scale.setScalar(s);

  const clips = new Map<string, AnimationClip>();
  if (!look.mount) {
    addOutlines(rider, shading);
    for (const c of gltf.animations) clips.set(c.name, c);
    return {
      root: rider,
      mixer: new AnimationMixer(rider),
      clips,
      height: BASE_HEIGHT * look.scale,
      materials,
      shading,
      mount: null,
      ...poses(rider),
    };
  }
  for (const c of seatedClips(look.body, gltf, rider)) clips.set(c.name, c);
  // A dying rider is thrown off (see MountRig.die): its falls are the whole-body clips.
  for (const name of [look.clips.death, look.clips.deathForward]) {
    const whole = gltf.animations.find((c) => c.name === name);
    if (whole) clips.set(name, whole);
  }
  const ride = seatOnMount(rider, look, look.mount, s, shading, materials, clips.get(look.clips.idle));
  addOutlines(ride.root, shading);
  return {
    ...ride,
    clips,
    materials,
    shading,
    ...poses(rider),
  };
}

const noPose = (): void => undefined;

function poses(rider: Object3D): Pick<UnitModel, 'pose' | 'unpose'> {
  const p = figurePose(rider);
  return { pose: p?.apply ?? noPose, unpose: p?.restore ?? noPose };
}

// ------------------------------------------------------------------------- mounts

/** Every clip of a body, re-cut for the saddle (cached per body: the seat is the same for all). */
const seatedByBody = new Map<Body, readonly AnimationClip[]>();

function seatedClips(body: Body, gltf: GLTF, rider: Object3D): readonly AnimationClip[] {
  const known = seatedByBody.get(body);
  if (known) return known;
  const sit = gltf.animations.find((c) => c.name === SEAT_CLIP);
  if (!sit) return gltf.animations;
  const seat = seatTracks(rider, sit);
  const out = gltf.animations.map((c) => seated(c, seat));
  seatedByBody.set(body, out);
  return out;
}

/**
 * Put the rider (already dressed and scaled) on a horse: the horse scaled to the rider, the rider
 * seated on its back bone so it rides every stride. Returns the combined root (facing +z, feet at
 * y = 0), its mixer with the horse standing, and its height.
 */
function seatOnMount(
  rider: Object3D,
  look: Look3D,
  mount: Mount,
  riderScale: number,
  shading: UnitShading,
  materials: MeshStandardMaterial[],
  idle: AnimationClip | undefined,
): Pick<UnitModel, 'root' | 'mixer' | 'height' | 'mount'> {
  const horseGltf = extrasLoaded.get(MOUNT_URL[mount.animal]);
  if (!horseGltf) throw new Error(`mount ${mount.animal} not loaded`);
  const root = new Group();
  root.name = 'unit';
  const horse = cloneSkinned(horseGltf.scene);
  horse.name = 'mount';
  root.add(horse);
  // Scale the horse to the rider by the model's own length (before its head grows and its legs
  // shorten), then stand the reshaped horse on the ground.
  const length = Math.max(1e-4, skinnedBox(horse).getSize(new Vector3()).z);
  const seatLocal = dressHorse(horse, mount);
  const hs = (HORSE_LENGTH * look.scale) / length;
  horse.scale.set(hs * HORSE_BUILD.across, hs * HORSE_BUILD.up, hs * HORSE_BUILD.along);
  horse.position.y = -skinnedBox(horse).min.y;
  // Its colours, through the same shading as the rider (hit glow, dissolve, outline). Its mesh is
  // in tiny units under a scaled armature, so the painted detail is told the scale; its legs are
  // long, so only the hooves take the grounding shade.
  dressMeshes(
    horse,
    dresser({ ...look, hue: null, accentHue: null, gild: false }, shading, materials, {
      objScale: horseObjScale(horse, riderScale),
      ground: 0.12,
    }),
  );

  // Stand the horse in its idle and the rider in its seated idle, then seat it on the horse's back.
  root.add(rider);
  const mixer = new AnimationMixer(root);
  const horseClips = new Map(horseGltf.animations.map((c) => [c.name, c]));
  const rig = new MountRig(mixer, horseClips, root, HORSE_LENGTH * HORSE_BUILD.along * look.scale, ++mounted);
  const pose = idle ? mixer.clipAction(idle, root) : null;
  pose?.play();
  mixer.update(0);
  root.updateMatrixWorld(true);
  const seatBone = horse.getObjectByName(SADDLE_BONE) ?? horse;
  // The saddle's top (a little above the bone without a dressed horse).
  const saddle = seatLocal
    ? seatBone.localToWorld(seatLocal)
    : seatBone.getWorldPosition(new Vector3()).add(new Vector3(0, 0.16 * HORSE_LENGTH * look.scale, 0));
  // Put the seated rider's hips on it: the hips sit a little above the seat.
  const hips = rider.getObjectByName('hips');
  const hipsAt = hips ? hips.getWorldPosition(new Vector3()) : new Vector3();
  saddle.y += HIPS_ABOVE_SEAT * look.scale;
  rider.position.add(saddle.sub(hipsAt));
  root.updateMatrixWorld(true);
  rig.carry(rider, seatBone);
  // Height of the figure: bodies and headgear, not a spear held upright.
  const all = skinnedBox(root, (o) => figureMesh(o) && shown(o, root));
  // The callers start their own idle (stopping the pose hands the rider back its rest pose).
  pose?.stop();
  return { root, mixer, height: Math.max(0.01, all.max.y), mount: rig };
}

/** How much larger the horse's mesh units are than the rider's, as the shader's noise sees them. */
function horseObjScale(horse: Object3D, riderScale: number): number {
  let mesh: SkinnedMesh | null = null;
  horse.traverse((o) => {
    if (!mesh && o instanceof SkinnedMesh) mesh = o;
  });
  if (!mesh) return 1;
  const ws = new Vector3();
  (mesh as SkinnedMesh).getWorldScale(ws);
  return ws.x / Math.max(1e-6, riderScale);
}

/** Whether `o` and every ancestor up to `root` are visible. */
function shown(o: Object3D, root: Object3D): boolean {
  for (let p: Object3D | null = o; p && p !== root.parent; p = p.parent) if (!p.visible) return false;
  return true;
}

/**
 * Bounds, in world space, of the posed meshes under `root` that pass `keep` (all by default).
 * Skins every vertex, so it is for building a model, not for every frame.
 */
function skinnedBox(root: Object3D, keep: (o: Object3D) => boolean = () => true): Box3 {
  root.updateMatrixWorld(true);
  const box = new Box3();
  root.traverse((o) => {
    if (!(o instanceof Mesh) || !keep(o)) return;
    if (o instanceof SkinnedMesh) o.skeleton.update();
    box.expandByObject(o, true);
  });
  return box;
}

// ------------------------------------------------------------------------- stylised shading

/** Value noise in GLSL, shared by the body shader and the outline shells (so they dissolve alike). */
const NOISE_GLSL = `
float mwHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float mwNoise(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(mwHash(i), mwHash(i + vec3(1,0,0)), f.x), mix(mwHash(i + vec3(0,1,0)), mwHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(mwHash(i + vec3(0,0,1)), mwHash(i + vec3(1,0,1)), f.x), mix(mwHash(i + vec3(0,1,1)), mwHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float mwDissolveField(vec3 p) { return mwNoise(p * 7.0) * 0.72 + mwNoise(p * 19.0) * 0.28; }
`;

/** Chunk markers a shader patch expected but did not find (a three.js upgrade renamed a chunk). */
export const shaderMisses: string[] = [];

/** String replacement on shader source that records a missing marker instead of silently doing nothing. */
class Patch {
  out: string;
  constructor(src: string) {
    this.out = src;
  }
  replace(marker: string, code: string): Patch {
    if (!this.out.includes(marker)) {
      shaderMisses.push(marker);
      console.warn(`[models] shader chunk not found: ${marker}`);
      return this;
    }
    this.out = this.out.replace(marker, code);
    return this;
  }
}

/** The character shader edits on a MeshStandardMaterial program (see addRimLight). */
export function patchCharacterShader(shader: { vertexShader: string; fragmentShader: string }): void {
  shader.vertexShader = new Patch(shader.vertexShader)
    .replace(
      'void main() {',
      'uniform float mwObjScale;\nattribute float mwCavity;\nvarying vec3 vMwObj;\nvarying float vMwY;\nvarying float vMwCav;\nvoid main() {',
    )
    .replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvMwObj = position * mwObjScale;\nvMwCav = mwCavity;',
    )
    .replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvMwY = (modelMatrix * vec4(transformed, 1.0)).y;',
    ).out;
  shader.fragmentShader = new Patch(shader.fragmentShader)
    .replace(
      'void main() {',
      `uniform vec3 rimColor;
uniform float rimStrength;
uniform float mwGround;
uniform vec3 mwHitColor;
uniform float mwHitAmt;
uniform vec3 mwHitDir;
uniform float mwDissolve;
uniform vec3 mwEdgeColor;
uniform float mwInkOn;
uniform float mwHatchOn;
varying vec3 vMwObj;
varying float vMwY;
varying float vMwCav;
${NOISE_GLSL}
${INK_GLSL}
void main() {`,
    )
    .replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      // A fallen body dissolves along a noise field; the edge about to go glows.
      float mwEdge = 0.0;
      if (mwDissolve > 0.0) {
        float mwD = mwDissolveField(vMwObj) - mwDissolve * 1.08;
        if (mwD < 0.0) discard;
        mwEdge = 1.0 - smoothstep(0.0, 0.07, mwD);
      }
      // Painted detail on the flat palette colours: two octaves of cloth / wear mottling,
      // plus grounding occlusion that darkens toward the feet.
      float mwN = mwNoise(vMwObj * 9.0) * 0.65 + mwNoise(vMwObj * 31.0) * 0.35;
      diffuseColor.rgb *= 0.9 + mwN * 0.2;
      diffuseColor.rgb *= mix(0.58, 1.0, smoothstep(0.0, mwGround, vMwY));
      // Baked creases sit in shadow; worn convex edges catch the light.
      // Low-poly forms read convex almost everywhere, so only the sharpest ridges and the real
      // folds count.
      float mwCrease = smoothstep(0.02, 0.45, vMwCav);
      float mwRidge = smoothstep(0.72, 1.0, -vMwCav);
      diffuseColor.rgb *= (1.0 - 0.55 * mwCrease) * (1.0 + 0.3 * mwRidge);`,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (mwNoise(vMwObj * 23.0) - 0.5) * 0.22 - mwRidge * 0.2 + mwCrease * 0.12, 0.12, 1.0);`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      {
        // Micro relief (hammered metal, cloth grain) as a procedural bump in object space,
        // faded out where it would be smaller than a pixel so it never shimmers.
        vec3 mwP = vMwObj * 22.0;
        float mwFade = 1.0 - smoothstep(0.3, 0.8, length(fwidth(mwP)));
        float mwH = mwNoise(mwP) * 0.7 + mwNoise(mwP * 2.3) * 0.3;
        vec3 mwDx = dFdx(-vViewPosition);
        vec3 mwDy = dFdy(-vViewPosition);
        vec3 mwR1 = cross(mwDy, normal);
        vec3 mwR2 = cross(normal, mwDx);
        float mwDet = dot(mwDx, mwR1);
        vec3 mwGrad = sign(mwDet) * (dFdx(mwH) * mwR1 + dFdy(mwH) * mwR2) * 0.0032 * mwFade;
        normal = normalize(abs(mwDet) * normal - mwGrad);
      }`,
    )
    .replace(
      '#include <tonemapping_fragment>',
      // Ink (spec 0017) on the linear light, before any tone mapping (the battle tone maps later,
      // in its output pass; the library and portraits here): the light flattened into bands, the
      // darker ones hatched on the figure.
      `if (mwInkOn > 0.5)
        gl_FragColor.rgb = mwInk(gl_FragColor.rgb, diffuseColor.rgb, vMwObj * ${INK.figureHatch.toFixed(1)}, ${INK.flatten}, ${INK.hatchStrength} * mwHatchOn, 1.0);
      #include <tonemapping_fragment>`,
    )
    .replace(
      '#include <dithering_fragment>',
      `vec3 mwNrm = normalize(normal);
      float rimF = 1.0 - max(dot(mwNrm, normalize(vViewPosition)), 0.0);
      gl_FragColor.rgb += rimColor * pow(rimF, 2.6) * rimStrength;
      if (mwHitAmt > 0.0) {
        // The side facing the blow lights up most, brightest at its rim.
        float mwSide = smoothstep(-0.3, 0.85, dot(mwNrm, mwHitDir));
        gl_FragColor.rgb += mwHitColor * mwHitAmt * (0.1 + mwSide * (0.28 + pow(rimF, 1.4) * 1.7));
      }
      // Hand-painted highlight on worn edges, so they read even in shadow.
      gl_FragColor.rgb += diffuseColor.rgb * mwRidge * 0.07;
      gl_FragColor.rgb += mwEdgeColor * mwEdge * 2.4;
      #include <dithering_fragment>`,
    ).out;
}

/**
 * Fresnel rim light, painted detail and battle feedback for a character material: lifts
 * silhouettes off the board, shades the baked creases and edges (see bakeCavity), glows on the
 * side a blow lands, and dissolves a fallen body with a glowing edge. `objScale` converts the
 * mesh's own units to the rider's, so a mount's noise and dissolve match its rider's; `ground` is
 * the height (world units) up to which the feet are shaded darker.
 */
function addRimLight(
  mat: MeshStandardMaterial,
  color: string,
  strength: number,
  fx: UnitShading,
  { objScale = 1, ground = 0.42 }: DressOptions = {},
): void {
  // Glowing pieces (eyes, gems, lamps) stay out of the ink; the rest is inked. Read once, here.
  const ink = mat.name !== 'Glow' && !(mat.userData as { noInk?: boolean }).noInk;
  const rimColor = new Color(color);
  // The human kit's painted textures (humans.ts): lifted by a gamma below 1, glowing faintly,
  // cloth recoloured through the outfit's mask and skin set to the unit's own tone.
  const ud = mat.userData as HumanMaterialData;
  const lift = ud.mwLift ?? 1;
  const self = ud.mwSelf ?? 0;
  const recolor = ud.mwRecolor ?? null;
  const mask = recolor ? humanMask(recolor.outfit) : null;
  mat.userData.mwObjScale = objScale;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.mwObjScale = { value: objScale };
    shader.uniforms.mwGround = { value: ground };
    shader.uniforms.rimColor = { value: rimColor };
    shader.uniforms.rimStrength = { value: strength };
    shader.uniforms.mwHitColor = fx.hitColor;
    shader.uniforms.mwHitAmt = fx.hitAmt;
    shader.uniforms.mwHitDir = fx.hitDir;
    shader.uniforms.mwDissolve = fx.dissolve;
    shader.uniforms.mwEdgeColor = fx.edgeColor;
    shader.uniforms.mwInkOn = { value: ink ? 1 : 0 };
    shader.uniforms.mwHatchOn = fx.hatch;
    patchCharacterShader(shader);
    const lifted = `pow(max(diffuseColor.rgb, vec3(0.0)), vec3(${lift.toFixed(3)}))`;
    let paint = '';
    if (recolor && mask) {
      shader.uniforms.mwMask = { value: mask.texture };
      shader.uniforms.mwClothP = { value: new Color(recolor.p) };
      shader.uniforms.mwClothS = { value: new Color(recolor.s) };
      shader.uniforms.mwRef = { value: new Vector2(mask.ref[0], mask.ref[1]) };
      shader.fragmentShader = shader.fragmentShader.replace(
        'void main() {',
        'uniform sampler2D mwMask;\nuniform vec3 mwClothP;\nuniform vec3 mwClothS;\nuniform vec2 mwRef;\nvoid main() {',
      );
      // Cloth regions take the unit's colours, keeping the painted folds (brightness over the
      // region's mean); leather and metal keep their paint, lifted.
      paint = `{
        float mwL = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        vec2 mwM = texture2D(mwMask, vMapUv).rg;
        vec3 mwRest = ${lifted};
        vec3 mwCp = mwClothP * clamp(mwL / mwRef.x, 0.35, 1.9);
        vec3 mwCs = mwClothS * clamp(mwL / mwRef.y, 0.35, 1.9);
        diffuseColor.rgb = mwRest * max(0.0, 1.0 - mwM.r - mwM.g) + mwCp * mwM.r + mwCs * mwM.g;
      }`;
    } else if (ud.mwSkin) {
      // The skin texture over its own mean colour: the unit's tone (the material colour) with the
      // painted shading kept.
      paint = `diffuseColor.rgb = diffuseColor.rgb / vec3(${SKIN_MEAN.map((x) => x.toFixed(4)).join(', ')});`;
    } else if (lift !== 1) paint = `diffuseColor.rgb = ${lifted};`;
    if (paint)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>\n${paint}`,
      );
    if (self > 0)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${self.toFixed(3)};`,
      );
  };
  mat.customProgramCacheKey = () =>
    `mw-rim5-${lift}-${self}-${recolor ? recolor.outfit : ud.mwSkin ? 'skin' : ''}`;
}

/**
 * Bake a per-vertex crease (+) / ridge (-) value from the mesh's own shape, once per geometry
 * (instances share geometry): for each vertex, the mean elevation of its neighbours above its
 * tangent plane. Folds, belts and joints come out concave, armour plate edges and knuckles convex.
 * Split vertices on hard edges are welded by position so neighbours across the edge count.
 */
export function bakeCavity(geo: BufferGeometry): void {
  if (geo.getAttribute('mwCavity')) return;
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  if (!pos || !nor) return;
  const n = pos.count;
  const out = new Float32Array(n);
  // Weld split vertices by position.
  const weld = new Map<string, number>();
  const group = new Uint32Array(n);
  const gx: number[] = [];
  const gy: number[] = [];
  const gz: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let g = weld.get(k);
    if (g === undefined) {
      g = gx.length;
      weld.set(k, g);
      gx.push(x);
      gy.push(y);
      gz.push(z);
    }
    group[i] = g;
  }
  const links: Set<number>[] = gx.map(() => new Set<number>());
  const index = geo.getIndex();
  const tris = index ? index.count : n;
  const at = (t: number): number => (index ? index.getX(t) : t);
  for (let t = 0; t + 2 < tris; t += 3) {
    const a = group[at(t)] ?? 0;
    const b = group[at(t + 1)] ?? 0;
    const c = group[at(t + 2)] ?? 0;
    links[a]?.add(b).add(c);
    links[b]?.add(a).add(c);
    links[c]?.add(a).add(b);
  }
  for (let i = 0; i < n; i++) {
    const g = group[i] ?? 0;
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = nor.getX(i);
    const ny = nor.getY(i);
    const nz = nor.getZ(i);
    let sum = 0;
    let cnt = 0;
    for (const o of links[g] ?? []) {
      const dx = (gx[o] ?? 0) - x;
      const dy = (gy[o] ?? 0) - y;
      const dz = (gz[o] ?? 0) - z;
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-6) continue;
      sum += (dx * nx + dy * ny + dz * nz) / len;
      cnt++;
    }
    out[i] = cnt > 0 ? Math.max(-1, Math.min(1, (sum / cnt) * 2.6)) : 0;
  }
  geo.setAttribute('mwCavity', new BufferAttribute(out, 1));
}

/** The ink outline shell's edits on a MeshBasicMaterial program: push out along normals, dissolve with the body. */
export function patchOutlineShader(shader: { vertexShader: string; fragmentShader: string }): void {
  shader.vertexShader = new Patch(shader.vertexShader)
    .replace(
      'void main() {',
      `uniform float outlineThickness;\nuniform float mwObjScale;\nvarying vec3 vMwObj;\n${NOISE_GLSL}\nvoid main() {`,
    )
    .replace(
      '#include <begin_vertex>',
      // A brush line: its width swells and thins along the surface (spec 0017).
      '#include <begin_vertex>\nvec3 mwO = position * mwObjScale;\nvMwObj = mwO;\ntransformed += normalize(normal) * outlineThickness * (0.8 + 0.4 * mwNoise(mwO * 3.5));',
    ).out;
  shader.fragmentShader = new Patch(shader.fragmentShader)
    .replace('void main() {', `uniform float mwDissolve;\nvarying vec3 vMwObj;\n${NOISE_GLSL}\nvoid main() {`)
    .replace(
      '#include <clipping_planes_fragment>',
      // Go slightly ahead of the body, so no ink rim hangs around a vanishing edge.
      '#include <clipping_planes_fragment>\nif (mwDissolve > 0.0 && mwDissolveField(vMwObj) < mwDissolve * 1.08 + 0.05 * smoothstep(0.0, 0.1, mwDissolve)) discard;',
    ).out;
}

const OUTLINE_COLOR = new Color('#0b0806');
/** Outline thickness in world units. */
const OUTLINE_WORLD = 0.026;

/**
 * Inverted-hull ink outline for every visible mesh (skinned bodies and bone-attached props):
 * a back-face copy pushed out along its normals. Gives the crisp, readable silhouettes of
 * modern stylised games without a post-process pass. It dissolves with the body.
 */
function addOutlines(root: Object3D, fx: UnitShading, weight = 1): void {
  root.updateMatrixWorld(true);
  const meshes: Mesh[] = [];
  root.traverse((o) => {
    const ud = o.userData as { outline?: boolean; noInk?: boolean };
    if (o instanceof Mesh && o.visible && !ud.outline && !ud.noInk) meshes.push(o as Mesh);
  });
  const ws = new Vector3();
  for (const m of meshes) {
    m.getWorldScale(ws);
    const thickness =
      (OUTLINE_WORLD * weight) / Math.max(1e-4, (Math.abs(ws.x) + Math.abs(ws.y) + Math.abs(ws.z)) / 3);
    const mat = new MeshBasicMaterial({ color: OUTLINE_COLOR, side: BackSide });
    const src: Material | undefined = Array.isArray(m.material) ? m.material[0] : m.material;
    const objScale = (src?.userData.mwObjScale as number | undefined) ?? 1;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.outlineThickness = { value: thickness };
      shader.uniforms.mwObjScale = { value: objScale };
      shader.uniforms.mwDissolve = fx.dissolve;
      patchOutlineShader(shader);
    };
    mat.customProgramCacheKey = () => 'mw-outline3';
    let hull: Mesh;
    if (m instanceof SkinnedMesh) {
      const sm = new SkinnedMesh(m.geometry, mat);
      sm.bind(m.skeleton, m.bindMatrix);
      sm.bindMode = m.bindMode;
      hull = sm;
    } else hull = new Mesh(m.geometry, mat);
    hull.position.copy(m.position);
    hull.quaternion.copy(m.quaternion);
    hull.scale.copy(m.scale);
    hull.frustumCulled = false;
    hull.castShadow = false;
    (hull.userData as { outline?: boolean }).outline = true;
    m.parent?.add(hull);
  }
}
