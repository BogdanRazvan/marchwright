import type { Scalar } from './ids';
import type { StatKey, StatMods, Stats } from './stats';

/** Resolve a per-level value. Levels are 1-based (1 = common) and clamped to the table. */
export function atLevel(value: Scalar, level: number): number {
  if (typeof value === 'number') return value;
  const i = Math.max(0, Math.min(value.length - 1, level - 1));
  return value[i] ?? value[0] ?? 0;
}

export function addMods(a: StatMods, b: StatMods): StatMods {
  const sum = (x: Partial<Stats> | undefined, y: Partial<Stats> | undefined): Partial<Stats> | undefined => {
    if (!x) return y;
    if (!y) return x;
    const out: Partial<Record<StatKey, number>> = { ...x };
    for (const k of Object.keys(y) as StatKey[]) out[k] = (out[k] ?? 0) + (y[k] ?? 0);
    return out;
  };
  const flat = sum(a.flat, b.flat);
  const pct = sum(a.pct, b.pct);
  return { ...(flat ? { flat } : {}), ...(pct ? { pct } : {}) };
}

/** Every number in `mods` times `k`. */
export function scaleMods(mods: StatMods, k: number): StatMods {
  const times = (x: Partial<Stats>): Partial<Stats> => {
    const out: Partial<Record<StatKey, number>> = {};
    for (const key of Object.keys(x) as StatKey[]) out[key] = (x[key] ?? 0) * k;
    return out;
  };
  return {
    ...(mods.flat ? { flat: times(mods.flat) } : {}),
    ...(mods.pct ? { pct: times(mods.pct) } : {}),
  };
}

export const STAT_KEYS: readonly StatKey[] = [
  'maxHp',
  'attackDamage',
  'attackSpeed',
  'range',
  'armor',
  'magicResist',
  'armorPen',
  'magicPen',
  'maxMana',
  'startingMana',
  'moveSpeed',
  'damageReductionFlat',
  'dodgeChance',
  'doubleCastChance',
  'manaGainMult',
  'manaFromDamageMult',
  'manaRegen',
  'damagePerCell',
  'critChance',
  'critDamage',
];
