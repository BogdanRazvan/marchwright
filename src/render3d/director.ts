/**
 * The battle director (spec 0070 H): camera moves layered over the player's own orbit. An opening
 * sweep, a nudge toward big casts, and slow motion with letterbox bars and a push-in on the final blow.
 * Any drag or wheel hands the camera back for the rest of the fight; the menu can turn it off.
 */
import type { BattleEvent } from '../core';

export const DIRECTOR = {
  /** Opening sweep: how far round it swings (degrees) during the countdown; the settle rate after it. */
  sweepDeg: 14,
  sweepRate: 1.5,
  /**
   * Cast nudge: share of the way toward the caster, how long it holds, and the gap between nudges (s).
   * Off: the board always sits in the middle of the screen.
   */
  nudge: 0,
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

/**
 * The opening sweep's extra azimuth at countdown progress `p` (0..1): out and back, smooth at both ends,
 * so the fight starts and settles on the view the board was placed in.
 */
export function sweepAt(p: number): number {
  const t = Math.min(1, Math.max(0, p));
  const s = Math.sin(Math.PI * t);
  return DIRECTOR.sweepDeg * s * s;
}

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
