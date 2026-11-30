import type { Amount, DamageType, Effect } from '../core/effects/types';
import type { Scalar } from '../core/ids';

/**
 * Shared building blocks for faction content: per-level scaling and the four damage-over-time
 * elements. Tune an element here and every ability that uses it follows.
 *
 *   fire   damage per second, nothing else
 *   poison less damage, slows movement
 *   frost  even less damage, heavy slow on attack speed and movement
 *   bleed  damage each cell the target moves (pushes and dashes included)
 */

/** Per-level value [common, rare, unique, legendary] from a common's base. */
export const lv = (base: number): number[] => [1, 1.7, 3.15, 5.85].map((k) => Math.round(base * k));

/** Per-level value that grows gently (durations, counts in tenths). */
export const lvSoft = (base: number): number[] =>
  [1, 1.1, 1.25, 1.5].map((k) => Math.round(base * k * 10) / 10);

const dmg = (dps: Scalar): Amount => ({ flat: dps, ap: true });

export const ELEMENTS = {
  fire: { damageType: 'magic' as DamageType, slow: undefined },
  poison: { damageType: 'magic' as DamageType, slow: { pct: { moveSpeed: -35 } } },
  frost: { damageType: 'magic' as DamageType, slow: { pct: { attackSpeed: -30, moveSpeed: -55 } } },
  bleed: { damageType: 'physical' as DamageType, slow: undefined },
} as const;

export const fire = (dps: Scalar, durationSec: Scalar = 3): Effect => ({
  type: 'dot',
  id: 'burn',
  dps: dmg(dps),
  durationSec,
  damageType: ELEMENTS.fire.damageType,
});

/** Fire that outlives its target: when the burning unit falls, it jumps to that unit's nearest ally. */
export const spreadingFire = (dps: Scalar, durationSec: Scalar = 3): Effect => ({
  type: 'dot',
  id: 'burn',
  dps: dmg(dps),
  durationSec,
  damageType: ELEMENTS.fire.damageType,
  spreads: true,
});

export const poison = (dps: Scalar, durationSec: Scalar = 4): Effect => ({
  type: 'dot',
  id: 'poison',
  dps: dmg(dps),
  durationSec,
  damageType: ELEMENTS.poison.damageType,
  stats: ELEMENTS.poison.slow,
});

export const frost = (dps: Scalar, durationSec: Scalar = 3): Effect => ({
  type: 'dot',
  id: 'frost',
  dps: dmg(dps),
  durationSec,
  damageType: ELEMENTS.frost.damageType,
  stats: ELEMENTS.frost.slow,
});

/** `perCell` damage each cell moved. */
export const bleed = (perCell: Scalar, durationSec: Scalar = 4): Effect => ({
  type: 'dot',
  id: 'bleed',
  dps: dmg(perCell),
  durationSec,
  damageType: ELEMENTS.bleed.damageType,
  onMove: true,
});

export const hit = (type: DamageType, amount: Scalar): Effect => ({
  type: 'damage',
  damageType: type,
  amount: { flat: amount, ap: true },
});
