/**
 * Builds a human unit from the free CC0 Quaternius kit (spec 0021): an outfit model is the rig;
 * the base body's head (its body is cut away under the clothes), eyes, brows, hair and beard are
 * rebound onto that rig; materials take the unit's tints; KayKit gear (weapons, shields, capes,
 * helmets) hangs on the hands, forearm, chest and head; and the unit's clip names point at the
 * kit's animations. Shading, outlines and height are done by models.ts like any other unit.
 */
import {
  AnimationClip,
  AnimationMixer,
  Box3,
  BufferGeometry,
  Color,
  Mesh,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  Vector3,
  type Bone,
  type Material,
  type Object3D,
} from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { humanClipFor, tintOf, type HumanLook } from '../art/human';
import type { Clips } from '../art/look3d';

const DIR = `${import.meta.env.BASE_URL}models/quaternius-humans/`;
const PARTS = [
  'Body_Male',
  'Body_Female',
  'Outfit_Male_Ranger',
  'Outfit_Female_Ranger',
  'Outfit_Male_Peasant',
  'Outfit_Female_Peasant',
  'Hair_Buzzed',
  'Hair_BuzzedFemale',
  'Hair_Long',
  'Hair_Buns',
  'Hair_SimpleParted',
  'Hair_Beard',
  'Hair_Brows_Regular',
  'Hair_Brows_Female',
] as const;

const loader = new GLTFLoader();
const parts = new Map<string, GLTF>();
let anims: GLTF | null = null;
let loading: Promise<void> | null = null;

/** Load the kit once (about 16 MB). */
export function preloadHumans(): Promise<void> {
  loading ??= Promise.all([
    ...PARTS.map((p) => loader.loadAsync(`${DIR}${p}.gltf`).then((g) => void parts.set(p, g))),
    loader.loadAsync(`${DIR}Animations.glb`).then((g) => {
      anims = g;
    }),
  ]).then(() => undefined);
  return loading;
}

function bones(root: Object3D): Map<string, Bone> {
  const out = new Map<string, Bone>();
  root.traverse((o) => {
    if ((o as Bone).isBone && !out.has(o.name)) out.set(o.name, o as Bone);
  });
  return out;
}

/** A skinned copy of `src` on the bones of the same names in `rig`, placed as `src` was. */
function rebind(
  src: SkinnedMesh,
  rig: Map<string, Bone>,
  geo: BufferGeometry = src.geometry,
): SkinnedMesh | null {
  const list: Bone[] = [];
  for (const b of src.skeleton.bones) {
    const t = rig.get(b.name);
    if (!t) return null;
    list.push(t);
  }
  const m = new SkinnedMesh(geo, src.material);
  m.name = src.name;
  src.updateWorldMatrix(true, false);
  src.matrixWorld.decompose(m.position, m.quaternion, m.scale);
  m.bind(
    new Skeleton(
      list,
      src.skeleton.boneInverses.map((x) => x.clone()),
    ),
    src.bindMatrix.clone(),
  );
  return m;
}

/** The base body cut down to its head and neck (the outfit covers the rest), once per body. */
const heads = new WeakMap<BufferGeometry, BufferGeometry>();
function headOnly(src: SkinnedMesh): BufferGeometry {
  const known = heads.get(src.geometry);
  if (known) return known;
  const keep = new Set(
    src.skeleton.bones.flatMap((b, i) => (b.name === 'Head' || b.name === 'neck_01' ? [i] : [])),
  );
  const g = src.geometry;
  const si = g.getAttribute('skinIndex');
  const sw = g.getAttribute('skinWeight');
  const dominant = (v: number): number => {
    let best = 0;
    let bw = -1;
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(v, k);
      if (w > bw) {
        bw = w;
        best = si.getComponent(v, k);
      }
    }
    return best;
  };
  const index = g.index;
  const tris: number[] = [];
  const count = index ? index.count : g.getAttribute('position').count;
  for (let t = 0; t < count; t += 3) {
    const a = index ? index.getX(t) : t;
    const b = index ? index.getX(t + 1) : t + 1;
    const c = index ? index.getX(t + 2) : t + 2;
    if (keep.has(dominant(a)) && keep.has(dominant(b)) && keep.has(dominant(c))) tris.push(a, b, c);
  }
  const out = g.clone();
  out.setIndex(tris);
  heads.set(src.geometry, out);
  return out;
}

/** Clone a material with a multiplied tint. */
/**
 * The kit's textures are painted dark (cloth averages about 60 of 255), too dark for the dim arena.
 * Each is brightened in the shader by a gamma below 1 (`mwLift`, models.ts), which lifts the darks
 * without washing out the lights; cloth needs the most.
 */
const LIFT = { cloth: 0.5, skin: 0.75, hair: 0.8, other: 0.8 } as const;
/** A faint glow in the texture's own colour, so the shadow side doesn't go black. */
const SELF_LIGHT = 0.2;
/** Environment reflection strength, matching the KayKit figures' lift. */
const ENV_LIGHT = 1.6;

function tinted(m: Material, hex: string | null, lift: number): Material {
  const c = (m as MeshStandardMaterial).clone();
  if (hex) c.color = new Color(hex);
  c.userData = { ...c.userData, mwLift: lift };
  c.emissiveMap = c.map;
  c.emissive = c.color.clone();
  c.emissiveIntensity = SELF_LIGHT;
  c.envMapIntensity = ENV_LIGHT;
  return c;
}

function tintAll(root: Object3D, hl: HumanLook): void {
  const cloth = tintOf(hl.cloth, 0.55);
  const skin = tintOf(hl.skin, 0.6);
  const hair = tintOf(hl.hairColor, 0.35);
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const pick = (m: Material): Material =>
      /Ranger|Peasant/.test(m.name)
        ? tinted(m, cloth, LIFT.cloth)
        : /Superhero|Regular/.test(m.name)
          ? tinted(m, skin, LIFT.skin)
          : /Hair/.test(m.name)
            ? tinted(m, hair, LIFT.hair)
            : tinted(m, null, LIFT.other);
    o.material = Array.isArray(o.material)
      ? (o.material as Material[]).map(pick)
      : pick(o.material as Material);
  });
}

const v1 = new Vector3();
const v2 = new Vector3();
const v3 = new Vector3();

/** The local axis (0 x, 1 y, 2 z) a mesh is longest along, and the sign toward its far end. */
function longAxis(o: Object3D): { axis: Vector3; length: number; box: Box3 } {
  // The prop sits at its own origin (its grip), so its box includes any inner transforms.
  o.updateMatrixWorld(true);
  const box = new Box3().setFromObject(o);
  const size = box.getSize(new Vector3());
  const k = size.x >= size.y && size.x >= size.z ? 0 : size.y >= size.z ? 1 : 2;
  const lo = box.min.getComponent(k);
  const hi = box.max.getComponent(k);
  const axis = new Vector3().setComponent(k, Math.abs(hi) >= Math.abs(lo) ? 1 : -1);
  return { axis, length: size.getComponent(k), box };
}

/** A copy of a KayKit prop's meshes as one static group (no bones), at its own origin. */
function propCopy(src: Object3D): Object3D {
  const c = src.clone(true);
  c.position.set(0, 0, 0);
  c.quaternion.identity();
  c.scale.set(1, 1, 1);
  c.visible = true;
  c.traverse((o) => {
    o.visible = true;
  });
  return c;
}

/** Hang a KayKit prop: oriented in the model's space at rest, then attached to its bone. */
function hang(root: Object3D, bone: Bone, prop: Object3D, at: Vector3, dir: Vector3, length: number): void {
  const { axis, length: own } = longAxis(prop);
  const s = length / Math.max(1e-4, own);
  prop.scale.setScalar(s);
  prop.quaternion.setFromUnitVectors(axis, dir.clone().normalize());
  prop.position.copy(at);
  prop.name = 'gear';
  root.add(prop);
  prop.updateMatrixWorld(true);
  bone.attach(prop);
}

/** Hang the unit's KayKit gear on the posed rig. `height` is the figure's height (model units). */
function hangGear(
  root: Object3D,
  rig: Map<string, Bone>,
  gear: readonly string[],
  find: (name: string) => Object3D | null,
  height: number,
): void {
  root.updateMatrixWorld(true);
  const pos = (n: string): Vector3 => rig.get(n)?.getWorldPosition(new Vector3()) ?? new Vector3();
  const grip = (side: 'r' | 'l'): { at: Vector3; dir: Vector3 } => {
    const idx = pos(`index_01_${side}`);
    const pk = pos(`pinky_01_${side}`);
    const hand = pos(`hand_${side}`);
    const at = v1.copy(idx).add(pk).multiplyScalar(0.5).lerp(hand, 0.35).clone();
    const dir = v2.copy(idx).sub(pk).normalize().clone();
    return { at, dir };
  };
  for (const name of gear) {
    const src = find(name);
    if (!src) continue;
    const prop = propCopy(src);
    if (/Shield/.test(name)) {
      const b = rig.get('lowerarm_l');
      if (!b) continue;
      const at = pos('lowerarm_l').lerp(pos('hand_l'), 0.5);
      // The shield's face turned outward and a little forward.
      const box = new Box3().setFromObject(prop);
      const size = box.getSize(v3);
      const thin = size.x <= size.y && size.x <= size.z ? 0 : size.y <= size.z ? 1 : 2;
      const normal = new Vector3().setComponent(thin, 1);
      prop.scale.setScalar((height * 0.32) / Math.max(size.x, size.y, size.z));
      prop.quaternion.setFromUnitVectors(normal, new Vector3(-1, 0, 0.35).normalize());
      prop.position.copy(at).add(new Vector3(-height * 0.05, 0, 0));
      prop.name = 'gear';
      root.add(prop);
      prop.updateMatrixWorld(true);
      b.attach(prop);
    } else if (/Cape|Cloak/.test(name)) {
      const b = rig.get('spine_03');
      if (!b) continue;
      const box = new Box3().setFromObject(prop);
      const size = box.getSize(v3);
      prop.scale.setScalar((height * 0.5) / Math.max(size.y, 1e-4));
      const at = pos('spine_03').add(new Vector3(0, height * 0.02, -height * 0.07));
      prop.position.copy(at).sub(new Vector3(0, box.max.y * prop.scale.y, 0));
      prop.name = 'gear';
      root.add(prop);
      prop.updateMatrixWorld(true);
      b.attach(prop);
    } else if (/Helmet|Hat|Hood/.test(name)) {
      const b = rig.get('Head');
      if (!b) continue;
      const box = new Box3().setFromObject(prop);
      const size = box.getSize(v3);
      // A helmet wraps the head (centred on it); a hat sits on top, its brim just over the brow.
      const hat = /Mage_Hat/.test(name);
      const w = height * (hat ? 0.2 : 0.15);
      prop.scale.setScalar(w / Math.max(size.x, 1e-4));
      const center = box.getCenter(new Vector3()).multiplyScalar(prop.scale.x);
      if (hat) center.y = box.min.y * prop.scale.x;
      const headTop = pos('Head').add(new Vector3(0, height * (hat ? 0.1 : 0.075), 0.01 * height));
      prop.position.copy(headTop).sub(center);
      prop.name = 'gear';
      root.add(prop);
      prop.updateMatrixWorld(true);
      b.attach(prop);
    } else {
      const side: 'r' | 'l' = /Offhand/.test(name) ? 'l' : 'r';
      const b = rig.get(`hand_${side}`);
      if (!b) continue;
      const { at } = grip(side);
      const out = side === 'r' ? 1 : -1;
      // How each kind of weapon is held in the idle stance, in the model's frame (+z forward).
      const [dir, length] = /Staff|Spear/.test(name)
        ? [new Vector3(0, 1, 0.08), height * 0.75]
        : /Longbow|^Bow$/.test(name)
          ? [new Vector3(0, 1, 0.1), height * 0.5]
          : /Crossbow/.test(name)
            ? [new Vector3(0, 0.1, 1), height * 0.34]
            : /2H_/.test(name)
              ? [new Vector3(-0.2 * out, 0.55, 0.8), height * 0.6]
              : /Spellbook/.test(name)
                ? [new Vector3(0, 1, 0), height * 0.13]
                : /Knife|Wand|Throwable/.test(name)
                  ? [new Vector3(0, 0.3, 1), height * 0.2]
                  : [new Vector3(0, 0.45, 1), height * 0.42];
      // Long hafts are held a third of the way up, not at the butt.
      const shift = /Staff|Spear/.test(name)
        ? dir
            .clone()
            .normalize()
            .multiplyScalar(-length * 0.35)
        : new Vector3();
      hang(root, b, prop, at.clone().add(shift), dir, length);
    }
  }
}

export interface HumanRig {
  readonly root: Object3D;
  /** Clips by the unit's own clip names (aliases of the kit's). */
  readonly clips: Map<string, AnimationClip>;
}

/**
 * Build a human unit (unscaled, at the origin, facing +z). `find` returns a KayKit prop by name;
 * `jobs` are the unit's clip names by job.
 */
export function buildHumanRig(hl: HumanLook, jobs: Clips, find: (name: string) => Object3D | null): HumanRig {
  const outfit = parts.get(`Outfit_${hl.sex}_${hl.outfit}`);
  const body = parts.get(`Body_${hl.sex}`);
  if (!outfit || !body || !anims) throw new Error('human kit not loaded');
  const root = cloneSkinned(outfit.scene);
  root.name = 'human';
  const rig = bones(root);
  // Outfit pieces.
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    if (/Head_Hood/.test(o.name)) o.visible = hl.hood;
    if (/Pauldron/.test(o.name)) o.visible = hl.pauldrons;
    if (/Bracer/.test(o.name)) o.visible = hl.bracers;
    if (/Belt/.test(o.name)) o.visible = hl.belts;
  });
  // Head, eyes, brows from the base body; hair and beard.
  const add = (g: GLTF | undefined, headCut: boolean): void => {
    g?.scene.traverse((o) => {
      if (!(o instanceof SkinnedMesh)) return;
      const sm = o as SkinnedMesh;
      const cut = headCut && /SuperHero/i.test(sm.name);
      const m = rebind(sm, rig, cut ? headOnly(sm) : sm.geometry);
      if (m) root.add(m);
    });
  };
  add(body, true);
  if (hl.hair && !hl.hood) add(parts.get(`Hair_${hl.hair}`), false);
  if (hl.beard) add(parts.get('Hair_Beard'), false);
  tintAll(root, hl);
  // Clips: each of the unit's clip names points at the kit's animation for that job.
  const ranged = hl.gear.some((g) => /Crossbow|^Bow$|^Longbow$/.test(g));
  const caster = hl.gear.some((g) => /Staff|Wand|Spellbook/.test(g));
  const clips = new Map<string, AnimationClip>();
  for (const [job, name] of Object.entries(jobs) as [string, string][]) {
    const src = anims.animations.find((a) => a.name === humanClipFor(job, ranged, caster));
    if (!src || clips.has(name)) continue;
    const c = src.clone();
    c.name = name;
    clips.set(name, c);
  }
  // Gear hangs with the rig in its idle stance (the rest pose is a T-pose).
  const idle = clips.get(jobs.idle);
  const mixer = new AnimationMixer(root);
  const action = idle ? mixer.clipAction(idle) : null;
  action?.play();
  mixer.update(0);
  root.updateMatrixWorld(true);
  const box = new Box3();
  root.traverse((o) => {
    if (o instanceof SkinnedMesh && o.visible) {
      o.skeleton.update();
      box.expandByObject(o, true);
    }
  });
  const height = Math.max(0.5, box.max.y - box.min.y);
  hangGear(root, rig, hl.gear, find, height);
  action?.stop();
  mixer.uncacheRoot(root);
  return { root, clips };
}

/** The kit's clip lengths for a unit's clip names (for the battle's swing timing). */
export function humanClipDuration(hl: HumanLook, jobs: Clips, clip: string): number {
  if (!anims) return 0;
  const ranged = hl.gear.some((g) => /Crossbow|^Bow$|^Longbow$/.test(g));
  const caster = hl.gear.some((g) => /Staff|Wand|Spellbook/.test(g));
  for (const [job, name] of Object.entries(jobs) as [string, string][])
    if (name === clip)
      return anims.animations.find((a) => a.name === humanClipFor(job, ranged, caster))?.duration ?? 0;
  return 0;
}
