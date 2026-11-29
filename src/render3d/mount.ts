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
  Matrix4,
  PropertyBinding,
  Quaternion,
  QuaternionKeyframeTrack,
  SkinnedMesh,
  VectorKeyframeTrack,
  type AnimationAction,
  type AnimationMixer,
  type KeyframeTrack,
  type Object3D,
  Vector3,
} from 'three';
import { HORSE_CLIPS, HORSE_STRIDE } from '../art/look3d';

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
export const COAT_PARTS: ReadonlySet<string> = new Set(['Main']);
export const MANE_PARTS: ReadonlySet<string> = new Set(['Hair']);

/**
 * Whether a mesh counts toward a mounted figure's height: skinned bodies (rider and horse) and
 * headgear count; weapons, shields and other hand-held gear don't (a spear held upright would
 * otherwise lift its health bar far above the rider's head).
 */
export function figureMesh(o: Object3D): boolean {
  if (o instanceof SkinnedMesh || o.name === 'puppet') return true;
  for (let p = o.parent; p; p = p.parent) if (p.name === 'head') return true;
  return false;
}

/** A rider's version of a clip: its upper body as it is, the seat below the waist. Same length. */
export function seated(clip: AnimationClip, seat: readonly KeyframeTrack[]): AnimationClip {
  const keep = clip.tracks.filter((t) => !LOWER_BODY.has(trackBone(t.name)));
  return new AnimationClip(clip.name, clip.duration, [...keep, ...seat]);
}

/**
 * Ground speed of the walk and gallop cycles at normal speed, in horse lengths (nose to tail, as
 * built) per second, measured from the hooves' stance in the clips, so the legs keep pace with the
 * travel speed.
 */
export const WALK_PACE = 0.13;
export const GALLOP_PACE = 1.29;
/** Travel speed (cells per second) from which it gallops, and below which it walks again. */
const GALLOP_FROM = 0.6;
const WALK_FROM = 0.5;
/** How far each cycle may be sped up or slowed down to keep pace (the walk is a slow one). */
const RATE = { walk: [0.6, 3.6], gallop: [0.28, 1.8] } as const;
/** It sets off above this speed and stops below the lower one (no flicker as a turn eases out). */
const START = 0.15;
const STOP = 0.05;
/** How long a thrown rider takes to hit the ground (seconds), and how far back it lands (lengths). */
const FALL_SEC = 0.42;
const FALL_BACK = 0.3;

type Gait = 'idle' | 'walk' | 'gallop';

/** The horse's actions: the gaits and the fall always, the idle variants and shies if it has them. */
type Actions = Record<'idle' | 'walk' | 'gallop' | 'death', AnimationAction> &
  Record<'idleShift' | 'idleLow' | 'hitLeft' | 'hitRight', AnimationAction | undefined>;

/** Clip names by job (`HORSE_CLIPS` for the game's horse). */
export type HorseClipNames = { readonly [K in keyof typeof HORSE_CLIPS]: string | null };

/** A small deterministic hash in [0, 1). */
function hash(a: number, b: number): number {
  let h = Math.imul(a ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(b + 0x6d2b79f5, 0x85ebca77);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

interface Fall {
  t: number;
  readonly fromY: number;
  readonly fromZ: number;
  readonly fromQ: Quaternion;
}

/**
 * The horse's actions on the unit's mixer: it stands (shifting its weight or lowering its head now
 * and then), walks or gallops in step with the travel speed, shies at blows and falls with its
 * rider, who is thrown off backwards.
 */
export class MountRig {
  private loop: AnimationAction;
  private gaitNow: Gait = 'idle';
  private dead = false;
  private flinching: AnimationAction | null = null;
  private flinchEnd = 0;
  private idleNext: number;
  private idleCount = 0;
  private lastTime = 0;
  private rider: Object3D | null = null;
  private seatBone: Object3D | null = null;
  /** The rider's seat in the seat bone's frame, and its turn relative to the bone. */
  private anchor: Vector3 | null = null;
  private turn: Quaternion | null = null;
  private fall: Fall | null = null;
  private readonly actions: Actions;

  /**
   * @param length the horse's length in cells, as built (its paces scale with it)
   * @param seed varies the idle; see `reseed`
   * @param names the model's clip names by job
   */
  constructor(
    private readonly mixer: AnimationMixer,
    clips: ReadonlyMap<string, AnimationClip>,
    private readonly root: Object3D,
    private readonly length = 1,
    private seed = 0,
    names: HorseClipNames = HORSE_CLIPS,
  ) {
    const need = (name: string): AnimationAction => {
      const c = clips.get(name);
      if (!c) throw new Error(`horse clip ${name} missing`);
      return mixer.clipAction(c, root);
    };
    const may = (name: string | null): AnimationAction | undefined => {
      const c = name ? clips.get(name) : undefined;
      return c ? mixer.clipAction(c, root) : undefined;
    };
    this.actions = {
      idle: need(names.idle ?? ''),
      walk: need(names.walk ?? ''),
      gallop: need(names.gallop ?? ''),
      death: need(names.death ?? ''),
      idleShift: may(names.idleShift),
      idleLow: may(names.idleLow),
      hitLeft: may(names.hitLeft),
      hitRight: may(names.hitRight),
    };
    for (const k of ['idle', 'idleShift', 'idleLow', 'walk', 'gallop'] as const)
      this.actions[k]?.setLoop(LoopRepeat, Infinity);
    for (const k of ['death', 'hitLeft', 'hitRight'] as const) this.actions[k]?.setLoop(LoopOnce, 1);
    this.actions.death.clampWhenFinished = true;
    this.loop = this.actions.idle;
    this.loop.play();
    this.idleNext = 0;
    this.reseed(seed);
  }

  /**
   * Vary the idle by `seed` (the battle passes the unit's id, so a replayed battle idles the same):
   * where in its idle it starts, and which idles follow. A row of horses never breathes in step.
   */
  reseed(seed: number): void {
    this.seed = seed;
    this.idleCount = 0;
    if (this.gaitNow !== 'idle' || this.dead || this.loop !== this.actions.idle) return;
    const len = this.loop.getClip().duration;
    this.loop.time = hash(seed, 1) * len;
    this.idleNext = this.mixer.time + len - this.loop.time;
  }

  /**
   * Carry `rider` (a child of the root, placed in the saddle while the horse stands in its first
   * idle frame) on `seatBone`. The rider follows the bone's position and turn each `update`, but not
   * its scale, so the horse can be squashed while its rider keeps its shape. On death the rider is
   * thrown off; on a revive it is back in the saddle.
   */
  carry(rider: Object3D, seatBone: Object3D): void {
    this.rider = rider;
    this.seatBone = seatBone;
    const { m, q } = this.boneInRoot();
    this.anchor = rider.position.clone().applyMatrix4(m.clone().invert());
    this.turn = q.clone().invert().multiply(rider.quaternion);
  }

  /**
   * The seat bone's transform in the root's frame (from its current local transforms), and its
   * turn. The turn leaves out the horse's squash (the node right under the root): a non-uniform
   * scale would shear it. Below that node every scale is uniform, so the rest decomposes exactly.
   */
  private boneInRoot(): { m: Matrix4; q: Quaternion } {
    const m = boneMatrix.identity();
    const chain = chainMatrix.identity();
    let top: Object3D | null = null;
    for (let o = this.seatBone; o && o !== this.root; o = o.parent) {
      o.updateMatrix();
      m.premultiply(o.matrix);
      if (o.parent === this.root) top = o;
      else chain.premultiply(o.matrix);
    }
    chain.decompose(tmpP, tmpR, tmpS);
    if (top) tmpR.premultiply(top.quaternion);
    return { m, q: tmpR };
  }

  /** Put the rider in the saddle, wherever the stride has carried it. */
  private follow(): void {
    const rider = this.rider;
    if (!rider || !this.anchor || !this.turn) return;
    const { m, q } = this.boneInRoot();
    rider.position.copy(this.anchor).applyMatrix4(m);
    rider.quaternion.copy(q).multiply(this.turn);
  }

  /** Where the standing idle is in its cycle, 0 to 1 (for tests). */
  idlePhase(): number {
    const a = this.actions.idle;
    return a.time / a.getClip().duration;
  }

  /** Stand, walk or gallop for a travel speed in cells per second (0 = standing). */
  gait(speed: number): void {
    if (this.dead) return;
    const moving = this.gaitNow !== 'idle';
    const gallopFrom = this.gaitNow === 'gallop' ? WALK_FROM : GALLOP_FROM;
    const next: Gait = speed <= (moving ? STOP : START) ? 'idle' : speed < gallopFrom ? 'walk' : 'gallop';
    const a = next === 'idle' ? this.actions.idle : this.actions[next];
    if (next !== 'idle') {
      const pace = (next === 'walk' ? WALK_PACE : GALLOP_PACE) * this.length;
      const [lo, hi] = RATE[next];
      a.timeScale = Math.min(hi, Math.max(lo, speed / pace));
    }
    if (next === this.gaitNow) return;
    this.gaitNow = next;
    if (this.flinching) {
      this.flinching.fadeOut(0.12);
      this.flinching = null;
    }
    this.fadeTo(a, next === 'idle' ? 0.3 : moving ? 0.25 : 0.15);
    if (next === 'idle') this.idleNext = this.mixer.time + a.getClip().duration;
  }

  /** Shy away from a blow: from its left (bearing > 0) or right. Not while moving or dead. */
  flinch(bearing: number): void {
    if (this.dead || this.gaitNow !== 'idle') return;
    const a = bearing > 0 ? this.actions.hitLeft : this.actions.hitRight;
    if (!a) return;
    if (this.flinching && this.flinching !== a) this.flinching.fadeOut(0.06);
    a.reset().setEffectiveWeight(1).fadeIn(0.06).play();
    this.loop.fadeOut(0.06);
    this.flinching = a;
    this.flinchEnd = this.mixer.time + a.getClip().duration / Math.max(0.01, a.timeScale) - 0.2;
  }

  /** Call once a frame after the mixer update: flinches hand back, idles vary, a thrown rider falls. */
  update(): void {
    const dt = Math.max(0, this.mixer.time - this.lastTime);
    this.lastTime = this.mixer.time;
    if (this.fall) this.falling(dt);
    else if (!this.dead) this.follow();
    if (this.flinching) {
      if (this.mixer.time < this.flinchEnd) return;
      this.flinching.fadeOut(0.2);
      this.flinching = null;
      this.loop.enabled = true;
      this.loop.setEffectiveWeight(1).fadeIn(0.2).play();
      // A whole idle cycle before the next variant, so its fade never fights this one.
      this.idleNext = this.mixer.time + this.loop.getClip().duration;
      return;
    }
    if (this.dead || this.gaitNow !== 'idle' || this.mixer.time < this.idleNext) return;
    // Now and then, between whole idle cycles: shift its weight or lower its head.
    const r = hash(this.seed, ++this.idleCount);
    const { idle, idleShift, idleLow } = this.actions;
    const next = (r < 0.5 ? idle : r < 0.78 ? idleShift : idleLow) ?? idle;
    if (next !== this.loop) this.fadeTo(next, 0.6);
    this.idleNext = this.mixer.time + next.getClip().duration;
  }

  /** Fall with the rider, who is thrown off backwards. */
  die(): void {
    if (this.dead) return;
    this.dead = true;
    this.flinching = null;
    // Everything else fades, an idle variant still fading out included.
    for (const a of Object.values(this.actions))
      if (a && a !== this.actions.death && a.isScheduled() && a.enabled) a.fadeOut(0.1);
    this.actions.death.reset().setEffectiveWeight(1).fadeIn(0.1).play();
    const rider = this.rider;
    if (rider) {
      this.fall = { t: 0, fromY: rider.position.y, fromZ: rider.position.z, fromQ: rider.quaternion.clone() };
    }
  }

  /** Back on its feet with the rider in the saddle (a revive). */
  revive(): void {
    if (!this.dead) return;
    this.dead = false;
    this.fall = null;
    this.actions.death.fadeOut(0.3);
    this.gaitNow = 'idle';
    this.loop = this.actions.idle;
    this.loop.reset().setEffectiveWeight(1).fadeIn(0.3).play();
    this.idleNext = this.mixer.time + this.loop.getClip().duration;
    this.follow();
  }

  /** The thrown rider drops to the ground (accelerating), lands a little behind and sits upright. */
  private falling(dt: number): void {
    const f = this.fall;
    const rider = this.rider;
    if (!f || !rider) return;
    f.t = Math.min(FALL_SEC, f.t + dt);
    const k = f.t / FALL_SEC;
    rider.position.y = f.fromY * (1 - k * k);
    rider.position.z = f.fromZ - FALL_BACK * this.length * (1 - (1 - k) * (1 - k));
    rider.quaternion.slerpQuaternions(f.fromQ, UPRIGHT, Math.min(1, k * 1.5));
    if (k >= 1) this.fall = null;
  }

  private fadeTo(a: AnimationAction, blend: number): void {
    if (a === this.loop) return;
    const from = this.loop;
    const stride = (x: AnimationAction): boolean => x === this.actions.walk || x === this.actions.gallop;
    a.reset().setEffectiveWeight(1).fadeIn(blend).play();
    // Walk to gallop and back: start the new cycle at the same point of the stride (lined up on the
    // front-left hoof's touchdown, which falls at a different point of each clip).
    if (stride(a) && stride(from)) {
      const touch = (x: AnimationAction): number =>
        x === this.actions.walk ? HORSE_STRIDE.walk : HORSE_STRIDE.gallop;
      const phase = from.time / from.getClip().duration - touch(from) + touch(a);
      a.time = (phase - Math.floor(phase)) * a.getClip().duration;
    }
    from.fadeOut(blend);
    this.loop = a;
  }
}

const UPRIGHT = new Quaternion();
const boneMatrix = new Matrix4();
const chainMatrix = new Matrix4();
const tmpP = new Vector3();
const tmpR = new Quaternion();
const tmpS = new Vector3();
