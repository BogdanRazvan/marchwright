import type { AilmentElement, Amount, DamageType, Effect } from '../core/effects/types';
import type { Scalar } from '../core/ids';

/**
 * Shared building blocks for faction content: per-level scaling and the four stacking ailments
 * (spec 0055). Each helper adds stacks to the target's shared pile of that element; every stack deals
 * `dps`. Caps, lengths, damage types and slows live in config `ailments`.
 *
 *   fire   magic damage, 5 stacks
 *   frost  magic damage, 6 stacks, each slows attack and movement
 *   poison magic damage, 20 stacks, each slows a little; every stack deals the same fixed damage (config)
 *   bleed  physical damage, 5 stacks, double while the target is on the move
 */

/** Per-level value [common, rare, unique, legendary] from a common's base. */
export const lv = (base: number): number[] => [1, 1.7, 3.15, 5.85].map((k) => Math.round(base * k));

/** Per-level value that grows gently (durations, counts in tenths). */
export const lvSoft = (base: number): number[] =>
  [1, 1.1, 1.25, 1.5].map((k) => Math.round(base * k * 10) / 10);

const dmg = (dps: Scalar): Amount => ({ flat: dps });

type Ailment = Extract<Effect, { type: 'ailment' }>;

const ailment = (element: AilmentElement, dps: Scalar, stacks?: Scalar): Ailment =>
  stacks === undefined
    ? { type: 'ailment', element, dps: dmg(dps) }
    : { type: 'ailment', element, dps: dmg(dps), stacks };

/** `dps` per stack; `stacks` per application (default 1). */
export const fire = (dps: Scalar, stacks?: Scalar): Effect => ailment('fire', dps, stacks);

/** Fire that outlives its target: when the burning unit falls, its stacks jump to that unit's nearest ally. */
export const spreadingFire = (dps: Scalar, stacks?: Scalar): Effect => ({
  ...ailment('fire', dps, stacks),
  spreads: true,
});

/** `stacks` per application; poison's damage is fixed in config. */
export const poison = (stacks: Scalar = 1): Effect => ({ type: 'ailment', element: 'poison', stacks });

export const frost = (dps: Scalar, stacks?: Scalar): Effect => ailment('frost', dps, stacks);

export const bleed = (dps: Scalar, stacks?: Scalar): Effect => ailment('bleed', dps, stacks);

export const hit = (type: DamageType, amount: Scalar): Effect => ({
  type: 'damage',
  damageType: type,
  amount: { flat: amount },
});
