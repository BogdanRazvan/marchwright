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
  NoColorSpace,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  TextureLoader,
  Vector3,
  type Texture,
  type Bone,
  type Material,
  type Object3D,
} from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { humanClipFor, type HumanLook, type HumanOutfit, type HumanSex } from '../art/human';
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

/**
 * Cloth masks for each outfit texture (red: main cloth, green: second cloth, the rest leather and
 * metal), made from the kit's own textures by colour clustering; `ref` is each region's mean linear
 * brightness, so the recolour keeps the painted folds.
 */
const MASKS: Record<HumanOutfit, { file: string; ref: readonly [number, number] }> = {
  Ranger: { file: 'T_Ranger_Mask.png', ref: [0.0696, 0.0126] },
  Peasant: { file: 'T_Peasant_Mask.png', ref: [0.2506, 0.0117] },
};
const masks = new Map<HumanOutfit, Texture>();

/** The cloth mask of an outfit, once loaded. */
export function humanMask(outfit: HumanOutfit): { texture: Texture; ref: readonly [number, number] } | null {
  const t = masks.get(outfit);
  return t ? { texture: t, ref: MASKS[outfit].ref } : null;
}

/** The skin textures' mean colour (linear), divided out so the unit's own tone shows. */
export const SKIN_MEAN = [0.34, 0.16, 0.078] as const;

/** What a human material tells the character shader (models.ts addRimLight). Plain data. */
export interface HumanMaterialData {
  /** Gamma below 1 lifting a dark texture. */
  mwLift?: number;
  /** Faint glow in the surface's own colour. */
  mwSelf?: number;
  /** Cloth recolour through the outfit's mask: main and second colours. */
  mwRecolor?: { outfit: HumanOutfit; p: string; s: string };
  /** Skin: the material colour is the tone, the texture only shades it. */
  mwSkin?: boolean;
}

const loader = new GLTFLoader();
const parts = new Map<string, GLTF>();
let anims: GLTF | null = null;
let loading: Promise<void> | null = null;

/** Load the kit once (about 16 MB). */
export function preloadHumans(): Promise<void> {
  loading ??= Promise.all([
    ...PARTS.map((p) => loader.loadAsync(`${DIR}${p}.gltf`).then((g) => void parts.set(p, g))),
    loader.loadAsync(`${DIR}Animations.glb`).then((g) => {
      // The clips' scale tracks would undo each figure's own proportions: dropped once, here.
      for (const a of g.animations) a.tracks = a.tracks.filter((t) => !t.name.endsWith('.scale'));
      anims = g;
    }),
    ...(Object.entries(MASKS) as [HumanOutfit, (typeof MASKS)[HumanOutfit]][]).map(([o, m]) =>
      new TextureLoader().loadAsync(`${DIR}${m.file}`).then((t) => {
        t.flipY = false;
        t.colorSpace = NoColorSpace;
        masks.set(o, t);
      }),
    ),
  ]).then(() => undefined);
  // A failed download may be tried again.
  loading.catch(() => {
    loading = null;
  });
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

/**
 * The kit's textures are painted dark (cloth averages about 60 of 255), too dark for the dim arena.
 * Leather, metal and hair are brightened in the shader by a gamma below 1 (`mwLift`); cloth is
 * recoloured in the unit's two colours; skin takes the unit's tone. All of them glow faintly in
 * their own colour (`mwSelf`), so the shadow side doesn't go black.
 */
const LIFT = { cloth: 0.5, hair: 0.8, other: 0.8 } as const;
const SELF_LIGHT = 0.2;
/** Environment reflection strength, matching the KayKit figures' lift. */
const ENV_LIGHT = 1.6;

function dressed(m: Material, color: string | null, data: HumanMaterialData): Material {
  const c = (m as MeshStandardMaterial).clone();
  if (color) c.color = new Color(color);
  c.userData = { ...c.userData, mwSelf: SELF_LIGHT, ...data };
  c.envMapIntensity = ENV_LIGHT;
  return c;
}

function dressAll(root: Object3D, hl: HumanLook): void {
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const pick = (m: Material): Material =>
      /Ranger|Peasant/.test(m.name)
        ? dressed(m, '#ffffff', {
            mwLift: LIFT.cloth,
            mwRecolor: { outfit: hl.outfit, p: hl.cloth, s: hl.cloth2 },
          })
        : /Superhero|Regular/.test(m.name)
          ? dressed(m, hl.skin, { mwSkin: true })
          : /Hair/.test(m.name)
            ? dressed(m, hl.hairColor, { mwLift: LIFT.hair })
            : dressed(m, null, { mwLift: LIFT.other });
    o.material = Array.isArray(o.material)
      ? (o.material as Material[]).map(pick)
      : pick(o.material as Material);
  });
}

/** Put the figure's build on the rig: head, chest and arm size as bone scales (kept, as no clip scales bones). */
function shapeRig(rig: Map<string, Bone>, hl: HumanLook): void {
  const { head, chest, width, arms } = hl.shape;
  // The lower spine carries the width (belly, hips and all above it); the chest bone takes it
  // on to the chest size; the neck undoes both, so the head is sized by `head` alone.
  rig.get('spine_01')?.scale.setScalar(width);
  rig.get('spine_03')?.scale.setScalar(chest / width);
  rig.get('neck_01')?.scale.setScalar(1 / chest);
  rig.get('Head')?.scale.setScalar(head);
  for (const side of ['l', 'r']) rig.get(`upperarm_${side}`)?.scale.setScalar(arms);
}

/**
 * The figure's hunch as a lean of the upper spine, put on after each mixer update and taken off
 * before the next (the clips write the spine's rotation every frame).
 */
export function hunchOf(
  root: Object3D,
  rig: Map<string, Bone>,
  hl: HumanLook,
): { pose: () => void; unpose: () => void } {
  const bone = rig.get('spine_02');
  const angle = hl.shape.hunch;
  if (!bone || angle <= 0.001) return { pose: () => undefined, unpose: () => undefined };
  const saved = new Quaternion();
  const parent = new Quaternion();
  const lean = new Quaternion();
  const axis = new Vector3();
  let on = false;
  return {
    pose: () => {
      if (on) return;
      saved.copy(bone.quaternion);
      bone.parent?.getWorldQuaternion(parent);
      // Forward lean about the figure's own right axis (its root's x), in the bone's parent space.
      axis.set(1, 0, 0).applyQuaternion(root.getWorldQuaternion(lean));
      lean.setFromAxisAngle(axis, angle);
      bone.quaternion.copy(parent.clone().invert().multiply(lean).multiply(parent).multiply(saved));
      on = true;
    },
    unpose: () => {
      if (!on) return;
      bone.quaternion.copy(saved);
      on = false;
    },
  };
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
  headScale: number,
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
      // Sized and placed for the figure's own head size (its Head bone is scaled).
      const w = height * (hat ? 0.2 : 0.15) * headScale;
      prop.scale.setScalar(w / Math.max(size.x, 1e-4));
      const center = box.getCenter(new Vector3()).multiplyScalar(prop.scale.x);
      if (hat) center.y = box.min.y * prop.scale.x;
      const headTop = pos('Head').add(
        new Vector3(0, height * (hat ? 0.1 : 0.075) * headScale, 0.01 * height * headScale),
      );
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
  /** The figure's hunch, put on after each mixer update and off before the next. */
  readonly pose: () => void;
  readonly unpose: () => void;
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
  shapeRig(rig, hl);
  if (hl.hair && !hl.hood) add(parts.get(`Hair_${hl.hair}`), false);
  if (hl.beard) add(parts.get('Hair_Beard'), false);
  dressAll(root, hl);
  const clips = humanClips(hl, jobs);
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
  hangGear(root, rig, hl.gear, find, height, hl.shape.head);
  action?.stop();
  mixer.uncacheRoot(root);
  return { root, clips, ...hunchOf(root, rig, hl) };
}

/** Each of the unit's clip names pointing at the kit's animation for that job. */
export function humanClips(hl: HumanLook, jobs: Clips): Map<string, AnimationClip> {
  const clips = new Map<string, AnimationClip>();
  if (!anims) return clips;
  const ranged = hl.gear.some((g) => /Crossbow|^Bow$|^Longbow$/.test(g));
  const caster = hl.gear.some((g) => /Staff|Wand|Spellbook/.test(g));
  for (const [job, name] of Object.entries(jobs) as [string, string][]) {
    const src = anims.animations.find((a) => a.name === humanClipFor(job, ranged, caster));
    if (!src || clips.has(name)) continue;
    const c = src.clone();
    c.name = name;
    clips.set(name, c);
  }
  return clips;
}

/** A bare copy of the kit's skeleton (its meshes removed), in the rest pose, named `human`. */
export function kitSkeleton(sex: HumanSex): { root: Object3D; rig: Map<string, Bone> } {
  const outfit = parts.get(`Outfit_${sex}_Ranger`);
  if (!outfit) throw new Error('human kit not loaded');
  const root = cloneSkinned(outfit.scene);
  root.name = 'human';
  const drop: Object3D[] = [];
  root.traverse((o) => {
    if (o instanceof Mesh) drop.push(o);
  });
  for (const o of drop) o.removeFromParent();
  return { root, rig: bones(root) };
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
