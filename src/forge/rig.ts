/**
 * The forge's skeleton (spec 0024): eighteen bones laid out from a figure's build. Every bone rests
 * unturned (its axes are the model's: +x the figure's left, +y up, +z forward), so a pose is just
 * turns from rest and reads the same on every bone. Pure maths.
 */
import { BUILD_RANGES, type Build } from '../art/figure';
import type { V3 } from './sdf';

export const BONES = [
  'root',
  'pelvis',
  'spine',
  'chest',
  'neck',
  'head',
  'upperarm_l',
  'forearm_l',
  'hand_l',
  'upperarm_r',
  'forearm_r',
  'hand_r',
  'thigh_l',
  'shin_l',
  'foot_l',
  'thigh_r',
  'shin_r',
  'foot_r',
] as const;
export type Bone = (typeof BONES)[number];

export const PARENT: Readonly<Record<Bone, Bone | null>> = {
  root: null,
  pelvis: 'root',
  spine: 'pelvis',
  chest: 'spine',
  neck: 'chest',
  head: 'neck',
  upperarm_l: 'chest',
  forearm_l: 'upperarm_l',
  hand_l: 'forearm_l',
  upperarm_r: 'chest',
  forearm_r: 'upperarm_r',
  hand_r: 'forearm_r',
  thigh_l: 'pelvis',
  shin_l: 'thigh_l',
  foot_l: 'shin_l',
  thigh_r: 'pelvis',
  shin_r: 'thigh_r',
  foot_r: 'shin_r',
};

/** Measures the modeller needs besides the joints. */
export interface Dims {
  /** Head size factor (1 is the forge's standard head). */
  readonly head: number;
  /** Chest and shoulders, hips, arms (1 is standard). */
  readonly bulk: number;
  readonly hips: number;
  readonly arms: number;
  readonly female: boolean;
}

export interface Rig {
  /** Each bone's joint at rest, in the model's space (metres). */
  readonly joints: Readonly<Record<Bone, V3>>;
  /** Fingertip (end of each hand) and toe tips. */
  readonly tips: Readonly<Record<'hand_l' | 'hand_r' | 'foot_l' | 'foot_r', V3>>;
  /** The head's centre and top of the skull. */
  readonly headCentre: V3;
  readonly dims: Dims;
}

/** Where a build number sits in its allowed range, 0 to 1. */
function along(b: Build, k: keyof Build): number {
  const [lo, hi] = BUILD_RANGES[k];
  return Math.max(0, Math.min(1, (b[k] - lo) / (hi - lo)));
}

const add = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mirror = (a: V3): V3 => [-a[0], a[1], a[2]];

/** Turn a point about the x axis through a pivot (positive leans up toward +z). */
function lean(p: V3, pivot: V3, angle: number): V3 {
  const y = p[1] - pivot[1];
  const z = p[2] - pivot[2];
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [p[0], pivot[1] + y * c - z * s, pivot[2] + y * s + z * c];
}

/** Lay out the skeleton for a build. */
export function rigFor(build: Build, female: boolean): Rig {
  const legs = 0.74 + 0.18 * along(build, 'legs');
  const torso = 0.4 + 0.12 * along(build, 'torso');
  const bulk = 0.86 + 0.42 * along(build, 'bulk');
  const hips = 0.86 + 0.36 * along(build, 'hips');
  const arms = 0.92 + 0.2 * along(build, 'arms');
  const head = 0.92 + 0.26 * along(build, 'head');
  const footY = 0.075;
  const hipY = footY + legs;
  const shoulder = 0.168 * bulk * (female ? 0.88 : 1);
  const hipW = 0.088 * hips * (female ? 1.08 : 1);
  const pelvis: V3 = [0, hipY, 0];
  const spine: V3 = [0, hipY + 0.11, -0.005];
  // The chest and everything on it lean forward by the figure's hunch, about the spine joint.
  const hunch = build.hunch * 0.8;
  const up = (p: V3): V3 => lean(p, spine, hunch);
  const chest = up([0, hipY + torso * 0.56, -0.005]);
  const neck = up([0, hipY + torso, -0.015]);
  const headJ = up([0, hipY + torso + 0.075, 0]);
  const headCentre = up([0, hipY + torso + 0.075 + 0.1 * head, 0.012]);
  const shoulderL = up([shoulder, hipY + torso - 0.04, -0.015]);
  // Arms rest well out from the body (an A pose), so the clay never glues them to the ribs.
  const upperDir = norm([0.55, -1, 0.02]);
  const foreDir = norm([0.5, -1, 0.1]);
  const elbowL = add(shoulderL, upperDir, 0.28 * arms);
  const wristL = add(elbowL, foreDir, 0.25 * arms);
  const tipL = add(wristL, norm([0.45, -1, 0.06]), 0.09 * Math.sqrt(arms));
  const hipL: V3 = [hipW, hipY - 0.035, 0];
  const kneeL: V3 = [hipW * 0.96, footY + legs * 0.52, 0.012];
  const ankleL: V3 = [hipW * 0.92, footY, -0.012];
  const toeL: V3 = [hipW * 0.92, 0.02, 0.135];
  return {
    joints: {
      root: [0, 0, 0],
      pelvis,
      spine,
      chest,
      neck,
      head: headJ,
      upperarm_l: shoulderL,
      forearm_l: elbowL,
      hand_l: wristL,
      upperarm_r: mirror(shoulderL),
      forearm_r: mirror(elbowL),
      hand_r: mirror(wristL),
      thigh_l: hipL,
      shin_l: kneeL,
      foot_l: ankleL,
      thigh_r: mirror(hipL),
      shin_r: mirror(kneeL),
      foot_r: mirror(ankleL),
    },
    tips: { hand_l: tipL, hand_r: mirror(tipL), foot_l: toeL, foot_r: mirror(toeL) },
    headCentre,
    dims: { head, bulk, hips, arms, female },
  };
}
