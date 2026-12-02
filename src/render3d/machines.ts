/**
 * Machines in the scene (spec 0047): a forged machine as a tree of nodes, one per hinge, each rigid
 * piece a plain mesh on its node and each string or sling a skinned mesh between its two nodes. Its
 * keyed motions become clips under the unit's clip names: turns, moves and the ammo hidden (a stepped
 * scale). Between the base and the turret sits an aim node the battle turns (`aim`), so a clip that
 * jolts the turret never undoes where it points. Three.js only draws; the shapes, mesh, paint, hinges
 * and motion are the forge's own.
 */
import {
  AnimationClip,
  Bone as TBone,
  BufferAttribute,
  BufferGeometry,
  Euler,
  Group,
  InterpolateDiscrete,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  QuaternionKeyframeTrack,
  Skeleton,
  SkinnedMesh,
  VectorKeyframeTrack,
  type KeyframeTrack,
} from 'three';
import type { Clips } from '../art/look3d';
import { bakeAmmo, bakeMachine, type MachinePiece } from '../forge/machines/bake';
import { machine, releaseFraction, type MachineId } from '../forge/machines/index';
import { livingPoses, motionLength, restHeight, restOffset, sweepRadius } from '../forge/machines/kinematics';
import type { MachineMotion, MachineRig } from '../forge/machines/types';
import type { Job } from '../forge/motion';

const nodeName = (b: string): string => `machine_${b}`;
const AIM = 'machine_aim';
/** Below this a hidden part is gone (zero would make a singular matrix). */
const HIDDEN = 1e-4;

interface Forged {
  readonly pieces: readonly { piece: MachinePiece; geometry: BufferGeometry }[];
  /** Model metres to world units: the turning circle fills the footprint's share of a cell. */
  readonly scale: number;
  /** World height at rest, and the larger of width and height (for portraits). */
  readonly height: number;
  readonly frame: number;
  readonly ammo: BufferGeometry;
}

/** Baked machines by id: built once, shared by every instance. */
const forged = new Map<MachineId, Forged>();

function geometryOf(p: MachinePiece, scale = 1): BufferGeometry {
  const g = new BufferGeometry();
  const pos = scale === 1 ? p.positions : p.positions.map((v) => v * scale);
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(p.normals, 3));
  g.setAttribute('color', new BufferAttribute(p.colors, 3));
  g.setIndex(new BufferAttribute(p.indices, 1));
  g.addGroup(0, p.matte, 0);
  g.addGroup(p.matte, p.indices.length - p.matte, 1);
  if (p.weights) {
    const n = p.weights.length;
    const si = new Uint16Array(n * 4);
    const sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      si[i * 4 + 1] = 1;
      const w = p.weights[i] ?? 1;
      sw[i * 4] = w;
      sw[i * 4 + 1] = 1 - w;
    }
    g.setAttribute('skinIndex', new BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new BufferAttribute(sw, 4));
  }
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

function forge(id: MachineId): Forged {
  let f = forged.get(id);
  if (!f) {
    const m = machine(id);
    const radius = sweepRadius(m.model, livingPoses(m));
    const scale = m.model.rig.footprint / (2 * radius);
    const height = restHeight(m.model) * scale;
    f = {
      pieces: bakeMachine(m.model).map((piece) => ({ piece, geometry: geometryOf(piece) })),
      scale,
      height,
      frame: Math.max(height, m.model.rig.footprint),
      ammo: geometryOf(bakeAmmo(m.model), scale),
    };
    forged.set(id, f);
  }
  return f;
}

/** The projectile a machine throws: its own loaded bolt or stone, at world size, centred. */
export function ammoGeometry(id: MachineId): BufferGeometry {
  return forge(id).ammo;
}

/** The node tree: each bone at rest, with the aim node between base and turret. */
function nodesOf(rig: MachineRig): { root: Group; nodes: Map<string, TBone>; aim: Object3D } {
  const root = new Group();
  root.name = 'machine';
  const nodes = new Map<string, TBone>();
  const aim = new Object3D();
  aim.name = AIM;
  for (const b of rig.bones) {
    const node = new TBone();
    node.name = nodeName(b.name);
    nodes.set(b.name, node);
  }
  for (const b of rig.bones) {
    const node = nodes.get(b.name);
    if (!node) continue;
    const off = restOffset(rig, b.name);
    if (b.name === 'turret') {
      aim.position.set(off[0], off[1], off[2]);
      nodes.get(b.parent ?? '')?.add(aim);
      aim.add(node);
      continue;
    }
    node.position.set(off[0], off[1], off[2]);
    const parent = b.parent ? nodes.get(b.parent) : null;
    (parent ?? root).add(node);
  }
  return { root, nodes, aim };
}

/** A keyed motion as a clip: turns as quaternions, moves as positions, hides as a stepped scale. */
function clipOf(name: string, m: MachineMotion, rig: MachineRig): AnimationClip {
  const times = m.keys.map((k) => k.t);
  const tracks: KeyframeTrack[] = [];
  const turned = new Set<string>();
  const moved = new Set<string>();
  const hidden = new Set<string>();
  for (const k of m.keys) {
    for (const b of Object.keys(k.pose.turn ?? {})) turned.add(b);
    for (const b of Object.keys(k.pose.move ?? {})) moved.add(b);
    for (const b of k.pose.hide ?? []) hidden.add(b);
  }
  const q = new Quaternion();
  const e = new Euler();
  for (const b of turned) {
    const values: number[] = [];
    for (const k of m.keys) {
      const r = k.pose.turn?.[b] ?? [0, 0, 0];
      q.setFromEuler(e.set(r[0], r[1], r[2], 'XYZ'));
      values.push(q.x, q.y, q.z, q.w);
    }
    tracks.push(new QuaternionKeyframeTrack(`${nodeName(b)}.quaternion`, times, values));
  }
  for (const b of moved) {
    // The turret's rest place is the aim node's; its own node rests at the origin.
    const off = b === 'turret' ? [0, 0, 0] : restOffset(rig, b);
    const values: number[] = [];
    for (const k of m.keys) {
      const mv = k.pose.move?.[b] ?? [0, 0, 0];
      values.push((off[0] ?? 0) + mv[0], (off[1] ?? 0) + mv[1], (off[2] ?? 0) + mv[2]);
    }
    tracks.push(new VectorKeyframeTrack(`${nodeName(b)}.position`, times, values));
  }
  for (const b of hidden) {
    const values: number[] = [];
    for (const k of m.keys) {
      const s = (k.pose.hide ?? []).includes(b) ? HIDDEN : 1;
      values.push(s, s, s);
    }
    tracks.push(new VectorKeyframeTrack(`${nodeName(b)}.scale`, times, values, InterpolateDiscrete));
  }
  return new AnimationClip(name, motionLength(m), tracks);
}

export interface BuiltMachine {
  readonly root: Group;
  readonly clips: Map<string, AnimationClip>;
  readonly height: number;
  readonly frame: number;
  /** Turn the top to the battle's yaw; the base keeps the yaw of the first call. */
  readonly aim: (yaw: number) => void;
}

/** A machine unit: its root (at the origin, facing +z, at world scale), clips, height and aim. */
export function buildMachine(id: MachineId, clipNames: Clips): BuiltMachine {
  const f = forge(id);
  const m = machine(id);
  const { root, nodes, aim } = nodesOf(m.model.rig);
  const matte = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  matte.name = 'ForgeMatte';
  const metal = new MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.7 });
  metal.name = 'ForgeMetal';
  const bends: { mesh: SkinnedMesh; bones: [TBone, TBone] }[] = [];
  for (const { piece, geometry } of f.pieces) {
    if (piece.bone) {
      const node = nodes.get(piece.bone);
      if (!node) continue;
      const mesh = new Mesh(geometry, [matte, metal]);
      mesh.name = `machine_piece_${piece.bone}`;
      // The geometry is in model space; the node sits at its pivot.
      const pivot = m.model.rig.bones.find((b) => b.name === piece.bone)?.pivot ?? [0, 0, 0];
      mesh.position.set(-pivot[0], -pivot[1], -pivot[2]);
      node.add(mesh);
    } else if (piece.bend) {
      const a = nodes.get(piece.bend[0]);
      const b = nodes.get(piece.bend[1]);
      if (!a || !b) continue;
      const mesh = new SkinnedMesh(geometry, [matte, metal]);
      mesh.name = 'machine_rope';
      mesh.frustumCulled = false;
      root.add(mesh);
      bends.push({ mesh, bones: [a, b] });
    }
  }
  root.updateMatrixWorld(true);
  for (const { mesh, bones } of bends) mesh.bind(new Skeleton(bones));
  root.scale.setScalar(f.scale);
  const clips = new Map<string, AnimationClip>();
  for (const [job, name] of Object.entries(clipNames) as [Job, string][]) {
    if (clips.has(name)) continue;
    clips.set(name, clipOf(name, m.motions[job], m.model.rig));
  }
  let base: number | null = null;
  return {
    root,
    clips,
    height: f.height,
    frame: f.frame,
    aim: (yaw) => {
      base ??= yaw;
      root.rotation.y = base;
      aim.rotation.y = yaw - base;
    },
  };
}

function motionOf(id: MachineId, clips: Clips, clip: string): MachineMotion | null {
  const m = machine(id);
  for (const [job, name] of Object.entries(clips) as [Job, string][])
    if (name === clip) return m.motions[job];
  return null;
}

/** A machine's clip length in seconds (0 for a clip it does not have). */
export function machineClipDuration(id: MachineId, clips: Clips, clip: string): number {
  const motion = motionOf(id, clips, clip);
  return motion ? motionLength(motion) : 0;
}

/** When a machine's clip lets its shot go, as a share of the clip (0.4 when it has no release). */
export function machineRelease(id: MachineId, clips: Clips, clip: string): number {
  const motion = motionOf(id, clips, clip);
  return motion ? releaseFraction(motion) : 0.4;
}
