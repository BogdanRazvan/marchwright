/**
 * The battle director (spec 0070 H): camera moves layered over the player's own orbit. An opening
 * sweep, a nudge toward big casts, and slow motion with letterbox bars and a push-in on the final blow.
 * Any drag or wheel hands the camera back for the rest of the fight; the menu can turn it off.
 */
import type { BattleEvent } from '../core';

export const DIRECTOR = {
  /** Opening sweep: start this far round (degrees) and ease home at this rate (per second). */
  sweepDeg: 26,
  sweepRate: 1.5,
  /** Cast nudge: share of the way toward the caster, how long it holds, and the gap between nudges (s). */
  nudge: 0.22,
  nudgeHold: 1.3,
  nudgeGap: 2.5,
  nudgeRate: 3,
  /** Final blow: battle seconds before and after it run slower, by this factor. */
  slowBefore: 0.45,
  slowAfter: 0.7,
  slow: 0.3,
  /** Push-in scale at the final blow, and the letterbox bars' share of the view height. */
  push: 1.09,
  bars: 0.075,
} as const;

/** The final blow: the last fall of the fight (the tick, and who fell), or null for a fight without one. */
export function finalBlow(events: readonly BattleEvent[]): { tick: number; uid: number } | null {
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e?.type === 'unitDied') return { tick: e.tick, uid: e.uid };
  }
  return null;
}

/**
 * How far into the final-blow window battle time `sec` is: 0 outside it, rising to 1 at the blow and
 * staying 1 until the window ends (a smooth ramp in, so the slow motion eases on).
 */
export function finalWeight(sec: number, blowSec: number): number {
  const from = blowSec - DIRECTOR.slowBefore;
  const to = blowSec + DIRECTOR.slowAfter;
  if (sec <= from || sec >= to) return 0;
  if (sec >= blowSec) return 1;
  const t = (sec - from) / DIRECTOR.slowBefore;
  return t * t * (3 - 2 * t);
}

/** Battle time multiplier at that weight: 1 normally, down to `DIRECTOR.slow` at the blow. */
export function slowFactor(weight: number): number {
  return 1 - (1 - DIRECTOR.slow) * weight;
}
