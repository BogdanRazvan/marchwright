/**
 * Which sprite frame shows (spec 0026). The 3D model keeps playing its clips (hidden in the pixel
 * look); the sprite reads the playing clip and how far in it is. Pure: no three.js.
 */
import type { Clips } from '../look3d';
import { SPRITE_FPS, type SpriteDef, type SpriteRole } from './types';

/** Every clip role the battle view plays, to the sprite animation that draws it. */
export const CLIP_ROLE: Readonly<Record<keyof Clips, SpriteRole>> = {
  idle: 'idle',
  run: 'run',
  attack: 'attack',
  attack2: 'attack',
  attack3: 'attack',
  cast: 'cast',
  hit: 'hit',
  hitHeavy: 'hit',
  guard: 'guard',
  death: 'death',
  deathForward: 'death',
  dodge: 'dodge',
  dodgeRight: 'dodge',
  dodgeBack: 'dodge',
  victory: 'victory',
};

/** The sprite animation for a clip name, looked up in the unit's clips; unknown → idle. */
export function roleOfClip(clips: Clips, name: string | null | undefined): SpriteRole {
  if (!name) return 'idle';
  for (const key of Object.keys(CLIP_ROLE) as (keyof Clips)[]) {
    if (clips[key] === name) return CLIP_ROLE[key];
  }
  return 'idle';
}

/** Whether a role loops (idle, run and the stunned daze); every other role is a one-shot. */
export function isLoopRole(role: SpriteRole): boolean {
  return role === 'idle' || role === 'run' || role === 'stunned';
}

/** The frame showing `t` sixteenths into an animation, walking through the holds, clamped to its ends. */
export function frameAtTicks(def: SpriteDef, role: SpriteRole, t: number): number {
  const frames = def.anims[role].frames;
  if (t < 0) return 0;
  let acc = 0;
  for (let i = 0; i < frames.length; i++) {
    acc += frames[i]?.hold ?? 1;
    if (t < acc) return i;
  }
  return frames.length - 1;
}

/** Sixteenths from an animation's start to the start of frame `i`. */
export function ticksBefore(def: SpriteDef, role: SpriteRole, i: number): number {
  let acc = 0;
  for (let f = 0; f < i; f++) acc += def.anims[role].frames[f]?.hold ?? 1;
  return acc;
}

/** Total length in sixteenths. */
export function totalTicks(def: SpriteDef, role: SpriteRole): number {
  return ticksBefore(def, role, def.anims[role].frames.length);
}

/**
 * A looping animation's frame: the clip's progress spread over the loop's whole length, so the
 * sprite loop wraps exactly when the clip does.
 */
export function loopFrame(def: SpriteDef, role: SpriteRole, time: number, duration: number): number {
  const n = totalTicks(def, role);
  const u = duration > 0 ? time / duration : 0;
  const t = Math.floor((u - Math.floor(u)) * n);
  return frameAtTicks(def, role, Math.min(n - 1, t));
}

/**
 * A one-shot's frame, driven by clip time at 16 frames a second (a sped up clip plays faster),
 * aligned so the contact frame starts exactly at the clip's contact time: it holds the first frame
 * before that alignment begins and the last frame after the end.
 */
export function oneShotFrame(
  def: SpriteDef,
  role: SpriteRole,
  time: number,
  duration: number,
  contactFraction: number,
): number {
  const contact = def.anims[role].contact;
  // With no contact to meet (a hit, a dodge, a death) it starts with the clip: nothing waits to react.
  const start =
    contact === undefined ? 0 : contactFraction * duration - ticksBefore(def, role, contact) / SPRITE_FPS;
  return frameAtTicks(def, role, Math.floor((time - start) * SPRITE_FPS + 1e-6));
}

/** Where a driven swing or shot stands: a phase, and how far through it (0 to 1; seconds after `hit`). */
export type SwingPhase =
  | { readonly at: 'ready' | 'coil' | 'strike'; readonly k: number }
  | { readonly at: 'hit'; readonly sec: number };

/**
 * The attack or cast frame of a driven swing. Every phase shows its own drawing: the wind-up fills the
 * time it has, the coil holds the drawn back pose, the strike is the smear alone, and the blow lands on the
 * contact frame, however long the unit's clip is.
 */
export function swingFrame(def: SpriteDef, role: SpriteRole, p: SwingPhase): number {
  const contact = def.anims[role].contact ?? 0;
  const smear = Math.max(0, contact - 1);
  const coil = Math.max(0, contact - 2);
  if (p.at === 'hit')
    return frameAtTicks(def, role, ticksBefore(def, role, contact) + Math.floor(p.sec * SPRITE_FPS + 1e-6));
  if (p.at === 'strike') return smear;
  return p.at === 'coil' ? coil : Math.min(coil, Math.floor(p.k * (coil + 1)));
}

/** One of the model's playing actions, as the picker sees it. */
export interface PlayingClip {
  readonly name: string;
  readonly enabled: boolean;
  readonly weight: number;
  /** Clip seconds played so far (smaller = started more recently). */
  readonly time: number;
}

/**
 * The action the sprite follows: enabled ones only; a one-shot beats the base loop; among equals
 * the highest effective weight, then the most recently started.
 */
export function pickPlaying<T extends PlayingClip>(clips: Clips, actions: readonly T[]): T | null {
  let best: T | null = null;
  let bestOne = false;
  for (const a of actions) {
    if (!a.enabled || a.weight <= 0) continue;
    const one = !isLoopRole(roleOfClip(clips, a.name));
    if (
      !best ||
      (one && !bestOne) ||
      (one === bestOne &&
        (a.weight > best.weight + 1e-6 || (Math.abs(a.weight - best.weight) <= 1e-6 && a.time < best.time)))
    ) {
      best = a;
      bestOne = one;
    }
  }
  return best;
}
