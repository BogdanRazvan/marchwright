/**
 * Riders and their mounts: a KayKit figure seated on the Quaternius horse (CC0). The rider's
 * clips keep their upper body and hold a riding pose below the waist, so every attack, cast and
 * reaction plays from the saddle. The horse's own clips run as separate actions on the unit's one
 * mixer (both skeletons hang under one root and no bone name is shared), driven by `MountRig`:
 * it stands, walks or gallops with the unit's travel speed, flinches at blows and falls when the
 * unit dies.
 */
import {
  AnimationClip,
  Euler,
  LoopOnce,
  LoopRepeat,
  PropertyBinding,
  Quaternion,
  QuaternionKeyframeTrack,
  SkinnedMesh,
  VectorKeyframeTrack,
  type AnimationAction,
  type AnimationMixer,
  type KeyframeTrack,
  type Object3D,
} from 'three';
import { HORSE_CLIPS } from '../art/look3d';

/**
 * A glTF node name as three.js loads it: the loader strips the dots, so the rig's "upperleg.l" is
 * the object (and track target) "upperlegl".
 */
export const nodeName = (gltfName: string): string => PropertyBinding.sanitizeNodeName(gltfName);

/** Bones below the waist: in a rider's clips they hold the seat instead of the clip's own motion. */
export const LOWER_BODY: ReadonlySet<string> = new Set(
  [
    'hips',
    'upperleg.l',
    'lowerleg.l',
    'foot.l',
    'toes.l',
    'upperleg.r',
    'lowerleg.r',
    'foot.r',
    'toes.r',
  ].map(nodeName),
);

/** The bone a track drives: "upperlegl.quaternion" → "upperlegl". */
export const trackBone = (track: string): string => track.slice(0, track.lastIndexOf('.'));

/**
 * The seat, from the chair pose: thighs lowered and spread to straddle the horse's barrel, shins
 * hanging down its flanks. Angles in radians, in the rider's own frame (+z ahead, +x its left).
 */
export const SEAT = { thighDown: 0.6, thighOut: 0.5, shinForward: 0.25 } as const;

const tmpQ = new Quaternion();
const parentQ = new Quaternion();
const rootQ = new Quaternion();

/** Turn a bone by `r`, given in the frame of `root` (so "down" and "out" mean the figure's own). */
function turnInRoot(root: Object3D, bone: Object3D | undefined, r: Quaternion): void {
  if (!bone?.parent) return;
  root.updateMatrixWorld(true);
  root.getWorldQuaternion(rootQ);
  const inv = rootQ.clone().invert();
  // The bone's and its parent's orientations relative to the root.
  const world = bone.getWorldQuaternion(tmpQ).premultiply(inv);
  const parent = bone.parent.getWorldQuaternion(parentQ).premultiply(inv);
  bone.quaternion.copy(parent.invert().multiply(r.clone().multiply(world)));
  bone.updateMatrixWorld(true);
}

/**
 * The seat as one-key tracks for the lower body, worked out on `rider` (a clone of its body). The
 * rider's bones are put back as they were afterwards.
 */
export function seatTracks(rider: Object3D, sit: AnimationClip): KeyframeTrack[] {
  const bones = new Map<string, Object3D>();
  for (const name of LOWER_BODY) {
    const b = rider.getObjectByName(name);
    if (b) bones.set(name, b);
  }
  const was = [...bones.values()].map((b) => [b, b.position.clone(), b.quaternion.clone()] as const);
  for (const t of sit.tracks) {
    const bone = bones.get(trackBone(t.name));
    if (!bone) continue;
    if (t.name.endsWith('.quaternion')) bone.quaternion.fromArray(t.values, 0);
    else if (t.name.endsWith('.position')) bone.position.fromArray(t.values, 0);
  }
  for (const [side, s] of [
    ['l', 1],
    ['r', -1],
  ] as const) {
    const thigh = bones.get(nodeName(`upperleg.${side}`));
    // Lower the thigh from the chair's level, then swing it out past the barrel.
    turnInRoot(rider, thigh, new Quaternion().setFromEuler(new Euler(SEAT.thighDown, 0, 0)));
    turnInRoot(
      rider,
      thigh,
      new Quaternion().setFromEuler(new Euler(0, s * SEAT.thighOut * 0.5, s * SEAT.thighOut)),
    );
    turnInRoot(
      rider,
      bones.get(nodeName(`lowerleg.${side}`)),
      new Quaternion().setFromEuler(new Euler(-SEAT.shinForward, 0, 0)),
    );
  }
  const tracks: KeyframeTrack[] = [];
  for (const [name, b] of bones) {
    tracks.push(new QuaternionKeyframeTrack(`${name}.quaternion`, [0], b.quaternion.toArray()));
    if (name === 'hips') tracks.push(new VectorKeyframeTrack('hips.position', [0], b.position.toArray()));
  }
  for (const [b, p, q] of was) {
    b.position.copy(p);
    b.quaternion.copy(q);
  }
  rider.updateMatrixWorld(true);
  return tracks;
}

/** The horse model's parts (material names) that take the coat colour, and the mane's. */
export const COAT_PARTS: ReadonlySet<string> = new Set(['Main', 'Main_Light', 'Main_Dark']);
export const MANE_PARTS: ReadonlySet<string> = new Set(['Hair']);

/**
 * Whether a mesh counts toward a mounted figure's height: skinned bodies (rider and horse) and
 * headgear count; weapons, shields and other hand-held gear don't (a spear held upright would
 * otherwise lift its health bar far above the rider's head).
 */
export function figureMesh(o: Object3D): boolean {
  if (o instanceof SkinnedMesh) return true;
  for (let p = o.parent; p; p = p.parent) if (p.name === 'head') return true;
  return false;
}

/** A rider's version of a clip: its upper body as it is, the seat below the waist. Same length. */
export function seated(clip: AnimationClip, seat: readonly KeyframeTrack[]): AnimationClip {
  const keep = clip.tracks.filter((t) => !LOWER_BODY.has(trackBone(t.name)));
  return new AnimationClip(clip.name, clip.duration, [...keep, ...seat]);
}

/** Travel speeds (cells per second) the horse's walk and gallop cycles are made for, and the switch. */
const WALK_PACE = 0.8;
const GALLOP_PACE = 2.2;
const GALLOP_FROM = 1.3;

type Gait = 'idle' | 'walk' | 'gallop';

/** The horse's actions on the unit's mixer. */
export class MountRig {
  private loop: AnimationAction;
  private gaitNow: Gait = 'idle';
  private dead = false;
  private flinching: AnimationAction | null = null;
  private flinchEnd = 0;
  private readonly actions: Record<keyof typeof HORSE_CLIPS, AnimationAction>;

  constructor(
    private readonly mixer: AnimationMixer,
    clips: ReadonlyMap<string, AnimationClip>,
    root: Object3D,
  ) {
    const act = (name: string): AnimationAction => {
      const c = clips.get(name);
      if (!c) throw new Error(`horse clip ${name} missing`);
      return mixer.clipAction(c, root);
    };
    this.actions = {
      idle: act(HORSE_CLIPS.idle),
      walk: act(HORSE_CLIPS.walk),
      gallop: act(HORSE_CLIPS.gallop),
      death: act(HORSE_CLIPS.death),
      hitLeft: act(HORSE_CLIPS.hitLeft),
      hitRight: act(HORSE_CLIPS.hitRight),
    };
    for (const k of ['idle', 'walk', 'gallop'] as const) this.actions[k].setLoop(LoopRepeat, Infinity);
    for (const k of ['death', 'hitLeft', 'hitRight'] as const) this.actions[k].setLoop(LoopOnce, 1);
    this.actions.death.clampWhenFinished = true;
    this.loop = this.actions.idle;
    this.loop.play();
  }

  /** Stand, walk or gallop for a travel speed in cells per second (0 = standing). */
  gait(speed: number): void {
    if (this.dead) return;
    const next: Gait = speed <= 0.05 ? 'idle' : speed < GALLOP_FROM ? 'walk' : 'gallop';
    const a = this.actions[next];
    if (next !== 'idle')
      a.timeScale = Math.min(1.8, Math.max(0.6, speed / (next === 'walk' ? WALK_PACE : GALLOP_PACE)));
    if (next === this.gaitNow) return;
    this.gaitNow = next;
    if (this.flinching) {
      this.flinching.fadeOut(0.12);
      this.flinching = null;
    }
    this.fadeTo(a, next === 'idle' ? 0.25 : 0.15);
  }

  /** Shy away from a blow: from its left (bearing > 0) or right. Not while moving or dead. */
  flinch(bearing: number): void {
    if (this.dead || this.gaitNow !== 'idle') return;
    const a = bearing > 0 ? this.actions.hitLeft : this.actions.hitRight;
    if (this.flinching && this.flinching !== a) this.flinching.fadeOut(0.06);
    a.reset().setEffectiveWeight(1).fadeIn(0.06).play();
    this.loop.fadeOut(0.06);
    this.flinching = a;
    this.flinchEnd = this.mixer.time + a.getClip().duration / Math.max(0.01, a.timeScale) - 0.2;
  }

  /** Call once a frame after the mixer update: hands a finished flinch back to the gait. */
  update(): void {
    if (!this.flinching || this.mixer.time < this.flinchEnd) return;
    this.flinching.fadeOut(0.2);
    this.flinching = null;
    this.loop.enabled = true;
    this.loop.setEffectiveWeight(1).fadeIn(0.2).play();
  }

  /** Fall with the rider. */
  die(): void {
    if (this.dead) return;
    this.dead = true;
    this.flinching?.fadeOut(0.1);
    this.flinching = null;
    this.loop.fadeOut(0.1);
    this.actions.death.reset().setEffectiveWeight(1).fadeIn(0.1).play();
  }

  /** Back on its feet (a revive). */
  revive(): void {
    if (!this.dead) return;
    this.dead = false;
    this.actions.death.fadeOut(0.3);
    this.gaitNow = 'idle';
    this.loop = this.actions.idle;
    this.loop.reset().setEffectiveWeight(1).fadeIn(0.3).play();
  }

  private fadeTo(a: AnimationAction, blend: number): void {
    if (a === this.loop) return;
    a.reset().setEffectiveWeight(1).fadeIn(blend).play();
    this.loop.fadeOut(blend);
    this.loop = a;
  }
}
