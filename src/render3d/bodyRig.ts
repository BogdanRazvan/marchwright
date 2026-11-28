/**
 * A thin procedural layer over a unit's skeletal clips: after the mixer poses the skeleton, small
 * rotations go on the spine, chest and head. Damped springs give hits a crisp, directional flinch
 * that overshoots and settles (the head lags the torso, so it whips); the head and chest turn
 * toward what the unit is watching; strikes coil and unwind the chest; stuns sway, frost shivers,
 * and the chest breathes at rest. Capes and soft hats hang on springs of their own: a cape trails
 * when the unit runs, swings when it turns or is struck, and settles; a tall hat wobbles.
 *
 * Rotations are given in the model's own frame (forward +z, left +x, up +y) and converted into
 * each bone's local space through its animated parents, so they read the same on every pose.
 * The clip pose is saved before the layer is added and put back before the next mixer update, so
 * nothing accumulates on a bone no clip animates. Costs a few quaternion multiplies per unit.
 */
import { Euler, Mesh, Quaternion, SkinnedMesh, type Object3D } from 'three';

interface Spring {
  x: number;
  v: number;
}

const spring = (): Spring => ({ x: 0, v: 0 });

/** Torso: stiff and quick. Head: softer, so it peaks a beat later (follow-through). */
const TORSO = { k: 420, zeta: 0.42 };
const HEAD = { k: 230, zeta: 0.36 };
/** Velocity per radian of impulse so the first peak lands close to the impulse (ζ ≈ 0.4). */
const KICK = 1.7;
/** Largest head turn toward what the unit watches. */
const LOOK_MAX = 0.75;
/** Cape: heavy and slow, swings past and settles. Hat: light, wobbles. */
const CAPE = { k: 55, zeta: 0.24 };
const HAT = { k: 150, zeta: 0.17 };

/** What the view asks of the layer this frame. */
export interface RigDrive {
  /** Bearing of what the unit watches, radians in its frame (0 ahead, + to its left). */
  lookYaw: number;
  /** 0..1: how much to look (0 while dead). */
  look: number;
  /** Chest twist from a strike's coil and unwind, radians (+ turns left). */
  coil: number;
  /** 0..1: dazed sway (stunned). */
  daze: number;
  /** 0..1: shivering (frozen). */
  shiver: number;
  /** 0..1: breathing (at rest). */
  breath: number;
  /** 0..1: running speed (capes trail). */
  run: number;
  /** Whole-body lean (+ forward) and bank (+ to its right) set on the model root, radians. */
  lean: number;
  roll: number;
  /** Seconds on the effects clock. */
  time: number;
}

export const restDrive = (): RigDrive => ({
  lookYaw: 0,
  look: 0,
  coil: 0,
  daze: 0,
  shiver: 0,
  breath: 0,
  run: 0,
  lean: 0,
  roll: 0,
  time: 0,
});

interface Joint {
  readonly bone: Object3D;
  /** Ancestors from just under the model root down to the bone's parent. */
  readonly chain: readonly Object3D[];
  /** The clip's pose this frame, before the layer. */
  readonly pose: Quaternion;
}

/** A cape or soft hat: a rigid prop on a bone, swung on its own springs about its own origin. */
interface Drape {
  readonly obj: Object3D;
  /** Its ink outline shell, when that is a sibling rather than a child. */
  readonly hull: Object3D | null;
  /** Ancestors from just under the model root down to its bone, inclusive. */
  readonly chain: readonly Object3D[];
  readonly rest: Quaternion;
  readonly kind: 'cape' | 'hat';
  readonly pitch: Spring;
  readonly roll: Spring;
}

const qa = new Quaternion();
const qb = new Quaternion();
const qr = new Quaternion();
const euler = new Euler(0, 0, 0, 'YXZ');

export class BodyRig {
  private readonly spine: Joint;
  private readonly chest: Joint;
  private readonly head: Joint;
  private readonly torso = { pitch: spring(), roll: spring(), twist: spring() };
  private readonly neck = { pitch: spring(), roll: spring() };
  private readonly drapes: readonly Drape[];
  private lookCur = 0;
  /** The layer is on the bones (cleared by restore, i.e. before the mixer writes a new pose). */
  private layered = false;
  /** Per-unit phase so dazed or breathing units never move in step. */
  private readonly phase: number;

  private constructor(spine: Joint, chest: Joint, head: Joint, phase: number, drapes: readonly Drape[]) {
    this.spine = spine;
    this.chest = chest;
    this.head = head;
    this.phase = phase;
    this.drapes = drapes;
  }

  /** Build the layer for a KayKit-rigged model, or null if the bones aren't there. */
  static create(root: Object3D, phase: number): BodyRig | null {
    const joint = (name: string): Joint | null => {
      let bone: Object3D | null = null;
      root.traverse((o) => {
        if (!bone && o.name === name && (o as { isBone?: boolean }).isBone) bone = o;
      });
      if (!bone) return null;
      const found: Object3D = bone;
      const chain: Object3D[] = [];
      for (let p = found.parent; p && p !== root; p = p.parent) chain.unshift(p);
      return { bone: found, chain, pose: found.quaternion.clone() };
    };
    const spine = joint('spine');
    const chest = joint('chest');
    const head = joint('head');
    if (!spine || !chest || !head) return null;
    // Visible rigid capes on the chest and soft hats on the head (helmets and hoods stay put;
    // a cloak skinned to the skeleton already moves with it).
    const drapes: Drape[] = [];
    root.traverse((o) => {
      const kind = /_(Cape|Cloak)$/.test(o.name) ? 'cape' : /_Hat$/.test(o.name) ? 'hat' : null;
      if (!kind || !o.visible || o instanceof SkinnedMesh) return;
      const bone = o.parent;
      if (!bone || bone.name !== (kind === 'cape' ? 'chest' : 'head')) return;
      if (kind === 'hat' && o.name === 'Barbarian_Hat') return; // a rigid horned helm
      const chain: Object3D[] = [];
      for (let p: Object3D | null = bone; p && p !== root; p = p.parent) chain.unshift(p);
      const hull =
        o instanceof Mesh
          ? (bone.children.find(
              (c) => (c.userData as { outline?: boolean }).outline && (c as Mesh).geometry === o.geometry,
            ) ?? null)
          : null;
      drapes.push({ obj: o, hull, chain, rest: o.quaternion.clone(), kind, pitch: spring(), roll: spring() });
    });
    return new BodyRig(spine, chest, head, phase, drapes);
  }

  /** A blow: pitch (+ forward), roll (+ to its right), twist (+ turn left), radians. */
  kick(pitch: number, roll: number, twist: number): void {
    const w = Math.sqrt(TORSO.k) * KICK;
    this.torso.pitch.v += pitch * w;
    this.torso.roll.v += roll * w;
    this.torso.twist.v += twist * w;
    const h = Math.sqrt(HEAD.k) * KICK * 1.2;
    this.neck.pitch.v += pitch * h;
    this.neck.roll.v += roll * h;
    // Props flick against the blow, then swing back.
    for (const dr of this.drapes) {
      const f = dr.kind === 'cape' ? 5 : 11;
      dr.pitch.v -= pitch * f;
      dr.roll.v -= roll * f;
    }
  }

  /**
   * Put the clip pose back (call before the mixer update, and before anything starts or stops a
   * clip). A no-op when the layer is not on, so calling it twice never rewinds a fresh pose.
   */
  restore(): void {
    if (!this.layered) return;
    this.spine.bone.quaternion.copy(this.spine.pose);
    this.chest.bone.quaternion.copy(this.chest.pose);
    this.head.bone.quaternion.copy(this.head.pose);
    this.layered = false;
  }

  /** Advance the springs and add the layer over the pose the mixer just wrote. */
  update(dt: number, d: RigDrive): void {
    if (this.layered) this.restore();
    else {
      this.spine.pose.copy(this.spine.bone.quaternion);
      this.chest.pose.copy(this.chest.bone.quaternion);
      this.head.pose.copy(this.head.bone.quaternion);
    }
    this.layered = true;
    if (dt > 0) {
      // Substeps keep the stiff springs stable on a long frame.
      const n = Math.min(8, Math.ceil(dt / (1 / 120)));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        step(this.torso.pitch, TORSO, h);
        step(this.torso.roll, TORSO, h);
        step(this.torso.twist, TORSO, h);
        step(this.neck.pitch, HEAD, h);
        step(this.neck.roll, HEAD, h);
      }
      const goal = Math.max(-LOOK_MAX, Math.min(LOOK_MAX, d.lookYaw)) * d.look;
      this.lookCur += (goal - this.lookCur) * (1 - Math.exp(-7 * dt));
      // Drapes hang under gravity: they lean against the body's own lean and trail a run.
      const bodyPitch = this.torso.pitch.x + d.lean;
      const bodyRoll = this.torso.roll.x + d.roll;
      for (const dr of this.drapes) {
        const cape = dr.kind === 'cape';
        const p = cape
          ? 0.05 + d.run * 0.55 - bodyPitch * 0.9 + 0.03 * Math.sin(d.time * 1.3 + this.phase)
          : -(bodyPitch * 0.5 + this.neck.pitch.x * 0.6) * 0.8 + d.run * 0.05 * Math.sin(d.time * 14);
        const r = cape ? -bodyRoll * 0.9 + 0.02 * Math.sin(d.time * 1.1 + this.phase * 1.3) : -bodyRoll * 0.5;
        for (let i = 0; i < n; i++) {
          step(dr.pitch, cape ? CAPE : HAT, h, p);
          step(dr.roll, cape ? CAPE : HAT, h, r);
        }
        // A cape can lift behind but never swing into the body; a hat only tilts so far.
        if (cape) dr.pitch.x = Math.max(-0.06, Math.min(1.1, dr.pitch.x));
        else dr.pitch.x = Math.max(-0.3, Math.min(0.3, dr.pitch.x));
        dr.roll.x = Math.max(-0.4, Math.min(0.4, dr.roll.x));
      }
    }
    const t = d.time;
    const ph = this.phase;
    const sway = d.daze;
    const tp = this.torso.pitch.x;
    const tr = this.torso.roll.x;
    const tw = this.torso.twist.x;
    const breathe = d.breath * Math.sin(t * 2.4 + ph);
    const shiverA = d.shiver * Math.sin(t * 61 + ph);
    const shiverB = d.shiver * Math.sin(t * 53 + ph * 2);
    turn(
      this.spine,
      tp * 0.45 + sway * 0.05 * Math.sin(t * 1.9 + ph),
      tw * 0.4,
      tr * 0.45 + sway * 0.09 * Math.sin(t * 2.3 + ph),
    );
    turn(
      this.chest,
      tp * 0.55 + breathe * 0.022 + shiverA * 0.014,
      tw * 0.6 + this.lookCur * 0.3 + d.coil,
      tr * 0.55 + shiverB * 0.018,
    );
    turn(
      this.head,
      this.neck.pitch.x * 0.6 + sway * 0.1 * Math.sin(t * 2.3 + ph + 0.8) - breathe * 0.012,
      this.lookCur * 0.7,
      this.neck.roll.x * 0.6 + sway * 0.12 * Math.sin(t * 1.7 + ph + 0.4),
    );
    for (const dr of this.drapes) {
      // Set from the rest pose every frame, so nothing accumulates: P⁻¹ · R · P · rest.
      qa.identity();
      for (const o of dr.chain) qa.multiply(o.quaternion);
      qr.setFromEuler(euler.set(dr.pitch.x, 0, dr.roll.x));
      qb.copy(qa).invert().multiply(qr).multiply(qa);
      dr.obj.quaternion.copy(dr.rest).premultiply(qb);
      dr.hull?.quaternion.copy(dr.obj.quaternion);
    }
  }
}

function step(s: Spring, p: { k: number; zeta: number }, h: number, target = 0): void {
  const c = 2 * p.zeta * Math.sqrt(p.k);
  s.v += (-p.k * (s.x - target) - c * s.v) * h;
  s.x += s.v * h;
}

/**
 * Rotate a joint by (pitch, yaw, roll) given in the model's frame: with P the model-space rotation
 * of its parent, the new local rotation is P⁻¹ · R · P · q.
 */
function turn(j: Joint, pitch: number, yaw: number, roll: number): void {
  if (Math.abs(pitch) + Math.abs(yaw) + Math.abs(roll) < 1e-5) return;
  qa.identity();
  for (const o of j.chain) qa.multiply(o.quaternion);
  // About +x tips the top forward (+z), about +y turns it left (+x), about +z tips it right (-x).
  qr.setFromEuler(euler.set(pitch, yaw, roll));
  // P⁻¹ · R · P · q
  qb.copy(qa).invert().multiply(qr).multiply(qa);
  j.bone.quaternion.premultiply(qb);
}
