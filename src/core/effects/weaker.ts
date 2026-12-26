import type { AbilityDef } from '../defs';
import type { Scalar } from '../ids';

const times = (v: Scalar, share: number): Scalar =>
  typeof v === 'number' ? v * share : v.map((x) => x * share);

/** The fields that hold an `Amount`: damage, healing, shields and damage over time. */
const AMOUNTS = new Set(['amount', 'cut', 'dps', 'hps']);

function scaled(value: unknown, share: number): unknown {
  if (Array.isArray(value)) return value.map((v) => scaled(v, share));
  if (typeof value !== 'object' || value === null) return value;
  const from = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(from).map(([key, v]) => {
      const isAmount = AMOUNTS.has(key) && typeof v === 'object' && v !== null && from.type !== 'gainMana';
      return [key, isAmount ? lessOf(v, share) : scaled(v, share)];
    }),
  );
}

interface LooseAmount {
  readonly flat?: Scalar;
  readonly pct?: { readonly of: string; readonly value: Scalar };
}

function lessOf(a: LooseAmount, share: number): LooseAmount {
  // A share of the damage the step before dealt is already a share of the weaker hit.
  if (a.pct?.of === 'previousStepDamage') return a;
  return {
    ...a,
    ...(a.flat !== undefined ? { flat: times(a.flat, share) } : {}),
    ...(a.pct ? { pct: { ...a.pct, value: times(a.pct.value, share) } } : {}),
  };
}

/**
 * The same skill at `share` (0..1) of its strength: its damage, healing and shields, in every part of it, those that
 * land later too. How long things last, and the mana it gives, stay. A Library page (spec 0124) is cast this way.
 */
export function weaker(ability: AbilityDef, share: number): AbilityDef {
  return share === 1 ? ability : (scaled(ability, share) as AbilityDef);
}
