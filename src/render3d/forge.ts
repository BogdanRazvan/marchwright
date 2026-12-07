/**
 * The forge in the scene (spec 0024): turns a baked figure into a skinned Three.js mesh on the
 * forge's own skeleton, and its keyed motions into animation clips under the unit's clip names.
 * Three.js only draws; the shapes, mesh, paint, skeleton and motion are the forge's own.
 */
import {
  AnimationClip,
  Bone as TBone,
  BufferAttribute,
  BufferGeometry,
  Euler,
  Group,
  MeshStandardMaterial,
  Quaternion,
  QuaternionKeyframeTrack,
  Skeleton,
  SkinnedMesh,
  VectorKeyframeTrack,
  type KeyframeTrack,
} from 'three';
import type { Figure } from '../art/figure';
import type { HumanLook } from '../art/human';
import type { Clips } from '../art/look3d';
import { bake, type Baked } from '../forge/bake';
import { modelFigure } from '../forge/model';
import { lengthOf, motionsFor, stanceOf, type Job, type Motion } from '../forge/motion';
import { BONES, PARENT, type Bone, type Rig } from '../forge/rig';

/** Baked figures and their rigs by unit id: built once, shared by every instance. */
const forged = new Map<string, { baked: Baked; rig: Rig; geometry: BufferGeometry }>();

const nodeName = (b: Bone): string => `forge_${b}`;

export interface ForgeInput {
  readonly id: string;
  readonly figure: Figure;
  readonly human: HumanLook;
  readonly props: readonly string[];
  readonly clips: Clips;
}

function store(id: string, baked: Baked, rig: Rig): { baked: Baked; rig: Rig; geometry: BufferGeometry } {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(baked.positions, 3));
  g.setAttribute('normal', new BufferAttribute(baked.normals, 3));
  g.setAttribute('color', new BufferAttribute(baked.colors, 3));
  g.setAttribute('skinIndex', new BufferAttribute(baked.skinIndex, 4));
  g.setAttribute('skinWeight', new BufferAttribute(baked.skinWeight, 4));
  g.setIndex(new BufferAttribute(baked.indices, 1));
  g.addGroup(0, baked.matte, 0);
  g.addGroup(baked.matte, baked.indices.length - baked.matte, 1);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const f = { baked, rig, geometry: g };
  forged.set(id, f);
  return f;
}

function forge(input: ForgeInput): { rig: Rig; geometry: BufferGeometry } {
  const f = forged.get(input.id);
  if (f) return f;
  // Not baked ahead (no worker, or it has not answered yet): bake here.
  const model = modelFigure(input);
  return store(input.id, bake(model), model.rig);
}

let baker: Worker | null | undefined;
const asked = new Set<string>();
const inputs = new Map<string, ForgeInput>();

function getBaker(): Worker | null {
  if (baker !== undefined) return baker;
  try {
    baker =
      typeof Worker === 'function'
        ? new Worker(new URL('./forge.worker.ts', import.meta.url), { type: 'module' })
        : null;
  } catch {
    baker = null;
  }
  if (baker) {
    baker.onmessage = (e: MessageEvent<{ id: string; baked: Baked }>) => {
      const input = inputs.get(e.data.id);
      if (!input || forged.has(e.data.id)) return;
      store(e.data.id, e.data.baked, modelFigure(input).rig);
    };
    // A broken worker: every figure bakes on the main thread when first shown, as before.
    baker.onerror = () => {
      baker = null;
    };
  }
  return baker;
}

/**
 * Bake these figures in a worker, ahead of the fight that first shows them: the board then builds
 * them from the baked mesh at once instead of freezing for the bake.
 */
export function prebakeForged(list: readonly ForgeInput[]): void {
  const w = getBaker();
  if (!w) return;
  for (const input of list) {
    if (forged.has(input.id) || asked.has(input.id)) continue;
    asked.add(input.id);
    inputs.set(input.id, input);
    w.postMessage({ id: input.id, input: { figure: input.figure, human: input.human, props: input.props } });
  }
}

/** The forge's skeleton as bones, each at rest (unturned) at its joint. */
function skeletonOf(rig: Rig): { root: TBone; bones: TBone[] } {
  const bones = new Map<Bone, TBone>();
  for (const b of BONES) {
    const bone = new TBone();
    bone.name = nodeName(b);
    const parent = PARENT[b];
    const j = rig.joints[b];
    const pj = parent ? rig.joints[parent] : [0, 0, 0];
    bone.position.set(j[0] - pj[0], j[1] - pj[1], j[2] - pj[2]);
    bones.set(b, bone);
    if (parent) bones.get(parent)?.add(bone);
  }
  const root = bones.get('root');
  if (!root) throw new Error('forge: no root bone');
  return { root, bones: BONES.map((b) => bones.get(b) ?? root) };
}

/** A keyed motion as a clip: each pose's turns as quaternions, hips and figure offsets as positions. */
function clipOf(name: string, m: Motion, rig: Rig): AnimationClip {
  const times = m.keys.map((k) => k.t);
  const tracks: KeyframeTrack[] = [];
  const used = new Set<Bone>();
  for (const k of m.keys)
    for (const key of Object.keys(k.pose))
      if ((BONES as readonly string[]).includes(key)) used.add(key as Bone);
  const q = new Quaternion();
  const e = new Euler();
  for (const b of used) {
    const values: number[] = [];
    for (const k of m.keys) {
      const r = k.pose[b] ?? [0, 0, 0];
      q.setFromEuler(e.set(r[0], r[1], r[2], 'XYZ'));
      values.push(q.x, q.y, q.z, q.w);
    }
    tracks.push(new QuaternionKeyframeTrack(`${nodeName(b)}.quaternion`, times, values));
  }
  const offset = (key: 'at' | 'lift', bone: Bone): void => {
    if (!m.keys.some((k) => k.pose[key])) return;
    const j = rig.joints[bone];
    const pj = PARENT[bone] ? rig.joints[PARENT[bone] ?? 'root'] : [0, 0, 0];
    const values: number[] = [];
    for (const k of m.keys) {
      const o = k.pose[key] ?? [0, 0, 0];
      values.push(j[0] - pj[0] + o[0], j[1] - pj[1] + o[1], j[2] - pj[2] + o[2]);
    }
    tracks.push(new VectorKeyframeTrack(`${nodeName(bone)}.position`, times, values));
  };
  offset('at', 'pelvis');
  offset('lift', 'root');
  return new AnimationClip(name, lengthOf(m), tracks);
}

function motionsOf(props: readonly string[]): Record<Job, Motion> {
  return motionsFor(
    stanceOf(props),
    props.some((p) => /Shield/.test(p)),
  );
}

/** A forged unit: its root (at the origin, facing +z, unscaled), clips and height. */
export function buildForged(input: ForgeInput): {
  root: Group;
  mesh: SkinnedMesh;
  clips: Map<string, AnimationClip>;
  height: number;
} {
  const { rig, geometry } = forge(input);
  const root = new Group();
  root.name = 'forge';
  const sk = skeletonOf(rig);
  root.add(sk.root);
  const matte = new MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
  matte.name = 'ForgeMatte';
  const metal = new MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.75 });
  metal.name = 'ForgeMetal';
  const mesh = new SkinnedMesh(geometry, [matte, metal]);
  mesh.name = 'forged';
  mesh.frustumCulled = false;
  root.add(mesh);
  root.updateMatrixWorld(true);
  mesh.bind(new Skeleton(sk.bones));
  const clips = new Map<string, AnimationClip>();
  const motions = motionsOf(input.props);
  for (const [job, name] of Object.entries(input.clips) as [Job, string][]) {
    if (clips.has(name)) continue;
    clips.set(name, clipOf(name, motions[job], rig));
  }
  // Measured to the top of the skull, so a tall hat doesn't shrink the figure under it.
  return { root, mesh, clips, height: rig.headCentre[1] + 0.12 * rig.dims.head };
}

/** A forged unit's clip length, for the battle's swing timing. */
export function forgedClipDuration(props: readonly string[], clips: Clips, clip: string): number {
  const motions = motionsOf(props);
  for (const [job, name] of Object.entries(clips) as [Job, string][])
    if (name === clip) return lengthOf(motions[job]);
  return 0;
}
