/**
 * A machine's hinges in motion (spec 0047): where each bone sits for a pose, and so where any point
 * of a part goes. Used to measure the turning circle a machine sweeps and to check its motions. The
 * maths matches what the scene does with the same pose (Three.js 'XYZ' Euler turns). Pure maths.
 */
import type { V3 } from '../sdf';
import type { Machine, MachineModel, MachineMotion, MachinePart, MachinePose, MachineRig } from './types';

/** An affine transform: a 3x3 rotation (row major) and a translation. */
interface Affine {
  readonly r: readonly number[];
  readonly t: V3;
}

/** A Three.js 'XYZ' Euler as a matrix: Rx · Ry · Rz. */
function eulerXYZ(e: V3): number[] {
  const [a, b, c] = e;
  const [ca, sa, cb, sb, cc, sc] = [
    Math.cos(a),
    Math.sin(a),
    Math.cos(b),
    Math.sin(b),
    Math.cos(c),
    Math.sin(c),
  ];
  return [
    cb * cc,
    -cb * sc,
    sb,
    ca * sc + sa * sb * cc,
    ca * cc - sa * sb * sc,
    -sa * cb,
    sa * sc - ca * sb * cc,
    sa * cc + ca * sb * sc,
    ca * cb,
  ];
}

const mulR = (a: readonly number[], b: readonly number[]): number[] => {
  const o: number[] = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      o.push(
        (a[i * 3] ?? 0) * (b[j] ?? 0) +
          (a[i * 3 + 1] ?? 0) * (b[3 + j] ?? 0) +
          (a[i * 3 + 2] ?? 0) * (b[6 + j] ?? 0),
      );
  return o;
};

const apply = (m: Affine, p: V3): V3 => [
  (m.r[0] ?? 0) * p[0] + (m.r[1] ?? 0) * p[1] + (m.r[2] ?? 0) * p[2] + m.t[0],
  (m.r[3] ?? 0) * p[0] + (m.r[4] ?? 0) * p[1] + (m.r[5] ?? 0) * p[2] + m.t[1],
  (m.r[6] ?? 0) * p[0] + (m.r[7] ?? 0) * p[1] + (m.r[8] ?? 0) * p[2] + m.t[2],
];

/** Each bone's rest offset from its parent's pivot (what the scene sets as the node's position). */
export function restOffset(rig: MachineRig, name: string): V3 {
  const b = rig.bones.find((x) => x.name === name);
  if (!b) throw new Error(`machine: no bone ${name}`);
  const p = b.parent ? rig.bones.find((x) => x.name === b.parent) : null;
  const pp: V3 = p ? p.pivot : [0, 0, 0];
  return [b.pivot[0] - pp[0], b.pivot[1] - pp[1], b.pivot[2] - pp[2]];
}

/** Every bone's transform for a pose: a point at its rest place maps through it to where it now is. */
export function bonesAt(rig: MachineRig, pose: MachinePose): Map<string, (p: V3) => V3> {
  const frames = new Map<string, Affine>();
  const frameOf = (name: string): Affine => {
    const known = frames.get(name);
    if (known) return known;
    const b = rig.bones.find((x) => x.name === name);
    if (!b) throw new Error(`machine: no bone ${name}`);
    const parent: Affine = b.parent ? frameOf(b.parent) : { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] };
    const off = restOffset(rig, name);
    const mv = pose.move?.[name] ?? [0, 0, 0];
    const local: V3 = [off[0] + mv[0], off[1] + mv[1], off[2] + mv[2]];
    const f: Affine = {
      r: mulR(parent.r, eulerXYZ(pose.turn?.[name] ?? [0, 0, 0])),
      t: apply(parent, local),
    };
    frames.set(name, f);
    return f;
  };
  const out = new Map<string, (p: V3) => V3>();
  for (const b of rig.bones) {
    const f = frameOf(b.name);
    const piv = b.pivot;
    out.set(b.name, (p) => apply(f, [p[0] - piv[0], p[1] - piv[1], p[2] - piv[2]]));
  }
  return out;
}

/** A motion's length in seconds. */
export function motionLength(m: MachineMotion): number {
  return m.keys[m.keys.length - 1]?.t ?? 0;
}

/** The bones a part moves with (one, or the two it bends between). */
export function bonesOf(p: MachinePart): readonly string[] {
  return 'bone' in p.follow ? [p.follow.bone] : p.follow.bend;
}

function corners(p: MachinePart): V3[] {
  const b = p.shape.box;
  const out: V3[] = [];
  for (let i = 0; i < 8; i++) out.push([i & 1 ? b[3] : b[0], i & 2 ? b[4] : b[1], i & 4 ? b[5] : b[2]]);
  return out;
}

/** The largest distance any part reaches from the turret's axis, over these poses. */
export function sweepRadius(model: MachineModel, poses: readonly MachinePose[]): number {
  const turret = model.rig.bones.find((b) => b.name === 'turret')?.pivot ?? [0, 0, 0];
  let r = 0;
  for (const pose of poses) {
    const at = bonesAt(model.rig, pose);
    for (const part of model.parts) {
      if (part.carve) continue;
      for (const bone of bonesOf(part)) {
        const f = at.get(bone);
        if (!f) continue;
        for (const c of corners(part)) {
          const w = f(c);
          r = Math.max(r, Math.hypot(w[0] - turret[0], w[2] - turret[2]));
        }
      }
    }
  }
  return r;
}

/** Every key pose of every motion but the deaths (a wreck may spill out of its cell). */
export function livingPoses(m: Machine): MachinePose[] {
  const out: MachinePose[] = [{}];
  for (const [job, motion] of Object.entries(m.motions))
    if (job !== 'death' && job !== 'deathForward') for (const k of motion.keys) out.push(k.pose);
  return out;
}

/** The machine's height at rest (top of its highest part), metres. */
export function restHeight(model: MachineModel): number {
  let h = 0;
  for (const p of model.parts) if (!p.carve) h = Math.max(h, p.shape.box[4]);
  return h;
}
