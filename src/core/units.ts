import type { GameConfig, TraitRule } from './config/types';
import type { ContentIndex, TraitDef, TraitThreshold, UnitDef } from './defs';
import type { TraitId, UnitId } from './ids';
import type { FightMods, StatMods, Stats } from './stats';
import { BOARD_H, BOARD_W } from './board';

/** A unit's worth in recruit points: its cost. Used for budgets, selling and the bot. */
export function unitValue(def: UnitDef): number {
  return def.cost;
}

/** Name of a rarity (1-based): how likely a unit is to be offered. */
export function rarityName(config: GameConfig, rarity: number): string {
  return config.units.rarities[rarity - 1] ?? `Rarity ${rarity}`;
}

export function baseStats(config: GameConfig, def: UnitDef): Stats {
  return { ...config.battle.defaultStats, ...def.stats };
}

/** The two classes whose units live by their skills (spec 0169): magic attacks, and mana from items. */
export const isCaster = (def: { readonly class?: TraitId }): boolean =>
  def.class === 'mystic' || def.class === 'herald';

export function isRanged(def: UnitDef): boolean {
  return def.stats.range > 1;
}

export interface ActiveTrait {
  readonly trait: TraitId;
  /** Distinct unit IDs of this trait. */
  readonly count: number;
  /** Index into thresholds, -1 if none reached. */
  readonly level: number;
}

/** Is a threshold met at this many distinct lines? */
export function thresholdMet(th: TraitThreshold, count: number): boolean {
  return th.match === 'exactly' ? count === th.count : count >= th.count;
}

/** Index of the threshold that applies at `count` (the highest one met), -1 if none. */
export function traitLevel(def: TraitDef, count: number): number {
  let level = -1;
  def.thresholds.forEach((th, i) => {
    if (thresholdMet(th, count)) level = i;
  });
  return level;
}

/** The traits a unit counts toward: its faction and, when it has one, its class. */
export function traitsOf(def: UnitDef): TraitId[] {
  return def.class === undefined ? [def.faction] : [def.faction, def.class];
}

/**
 * Trait counts for a team. Distinct lines only (spec 0032): a 1 star and a 2 star of one line count once.
 * Sorted: active first, then by count. `rule` is how the side's warlord counts them (spec 0163).
 */
export function teamTraits(ix: ContentIndex, defs: readonly UnitId[], rule?: TraitRule): ActiveTrait[] {
  const members = new Map<TraitId, Set<UnitId>>();
  for (const id of defs) {
    const def = ix.db.units[id];
    if (!def) continue;
    if (def.pool === 'summon' || def.unaligned) continue;
    for (const trait of traitsOf(def)) {
      const set = members.get(trait) ?? new Set<UnitId>();
      set.add(ix.lineRoot.get(id) ?? id);
      members.set(trait, set);
    }
  }
  const out: ActiveTrait[] = [];
  for (const [trait, set] of members) {
    const def = ix.db.traits[trait];
    if (!def) continue;
    const level = traitLevel(def, set.size);
    const count = set.size + (rule && def.kind === 'faction' && set.size >= rule.from ? rule.plus : 0);
    const raised = traitLevel(def, count);
    out.push(raised >= level ? { trait, count, level: raised } : { trait, count: set.size, level });
  }
  return out.sort((a, b) => b.level - a.level || b.count - a.count || (a.trait < b.trait ? -1 : 1));
}

/** Thresholds that apply to one unit given its team's traits. */
export function traitEffectsFor(
  ix: ContentIndex,
  def: UnitDef,
  traits: readonly ActiveTrait[],
): { trait: TraitId; threshold: TraitThreshold; member: boolean }[] {
  const out: { trait: TraitId; threshold: TraitThreshold; member: boolean }[] = [];
  if (def.unaligned) return out;
  const own = traitsOf(def);
  for (const at of traits) {
    if (at.level < 0) continue;
    const t = ix.db.traits[at.trait];
    const th = t?.thresholds[at.level];
    if (!t || !th) continue;
    const member = own.includes(at.trait);
    if (th.appliesTo === 'allAllies' || member) out.push({ trait: at.trait, threshold: th, member });
  }
  return out;
}

/** What is left after every cut (0..1 each): cuts of one source add up, different ones multiply. */
function leftAfter(cuts: readonly { source: string | undefined; cut: number }[]): number {
  let left = 1;
  cuts.forEach((c, i) => {
    if (c.source === undefined) left *= Math.max(0, 1 - c.cut);
    else if (cuts.findIndex((o) => o.source === c.source) === i) {
      let sum = 0;
      for (const o of cuts) if (o.source === c.source) sum += o.cut;
      left *= Math.max(0, 1 - sum);
    }
  });
  return left;
}

/** Stats a unit gains from when they are cut: those cuts are buffs, so they add up like raises. */
const CUT_HELPS: ReadonlySet<keyof Stats> = new Set([
  'damageTakenMult',
  'damageTakenFromOthers',
  'decayPct',
  'maxMana',
]);

/** What the percent modifiers multiply `k` by: raises add up, then each cut takes its share of what is left. */
export function pctScale(mods: readonly FightMods[], k: keyof Stats): number {
  let up = 0;
  let cuts: { source: string | undefined; cut: number }[] | null = null;
  for (const m of mods) {
    const v = m.pct?.[k];
    if (!v) continue;
    if (v > 0 || m.undo || CUT_HELPS.has(k)) up += v;
    else (cuts ??= []).push({ source: m.source, cut: -v / 100 });
  }
  return Math.max(0, 1 + up / 100) * (cuts ? leftAfter(cuts) : 1);
}

/** Different misses are rolled as if one after the other: 30% and 40% miss 58%, never 70%. */
function missOf(base: number, mods: readonly FightMods[]): number {
  const cuts = [{ source: undefined as string | undefined, cut: base }];
  for (const m of mods) if (m.flat?.missChance) cuts.push({ source: m.source, cut: m.flat.missChance });
  return 1 - leftAfter(cuts);
}

/** Apply mods: (base + flat) * `pctScale`. */
export function applyMods(base: Stats, mods: readonly FightMods[], meleeRangeLocked: boolean): Stats {
  const out = { ...base };
  const keys = Object.keys(base) as (keyof Stats)[];
  for (const k of keys) {
    let flat = 0;
    for (const m of mods) flat += m.flat?.[k] ?? 0;
    out[k] = (base[k] + flat) * pctScale(mods, k);
  }
  out.missChance = missOf(base.missChance, mods);
  if (meleeRangeLocked) out.range = base.range;
  // Range never reaches past the board (spec 0045), and nothing changes the closest it can reach.
  out.range = Math.min(Math.max(BOARD_W, BOARD_H), Math.max(1, Math.round(out.range)));
  out.minRange = base.minRange;
  out.attackSpeed = Math.max(0.1, out.attackSpeed);
  out.dodgeChance = Math.min(0.75, Math.max(0, out.dodgeChance));
  out.missChance = Math.min(1, Math.max(0, out.missChance));
  out.critChance = Math.min(1, Math.max(0, out.critChance));
  out.critDamage = Math.max(1, out.critDamage);
  out.doubleCastChance = Math.min(1, Math.max(0, out.doubleCastChance));
  out.armor = Math.max(-50, out.armor);
  out.magicResist = Math.max(-50, out.magicResist);
  out.armorPen = Math.min(1, Math.max(0, out.armorPen));
  out.magicPen = Math.min(1, Math.max(0, out.magicPen));
  out.moveSpeed = Math.max(0, out.moveSpeed);
  out.attackDamage = Math.max(0, out.attackDamage);
  out.maxMana = Math.max(0, out.maxMana);
  return out;
}

/** Stats a unit would enter battle with (for tooltips). Excludes timed buffs. */
export function previewStats(
  ix: ContentIndex,
  config: GameConfig,
  defId: UnitId,
  items: readonly string[],
  bonus: StatMods,
  traits: readonly ActiveTrait[],
): Stats | null {
  const def = ix.db.units[defId];
  if (!def) return null;
  const mods: StatMods[] = [bonus];
  if (def.passive?.stats) mods.push(def.passive.stats);
  for (const id of items) {
    const it = ix.db.items[id];
    if (it) mods.push(it.stats);
  }
  for (const { threshold, member } of traitEffectsFor(ix, def, traits)) {
    if (threshold.stats) mods.push(threshold.stats);
    if (member && threshold.memberStats) mods.push(threshold.memberStats);
  }
  return applyMods(baseStats(config, def), mods, !config.battle.rangeModsAffectMelee && !isRanged(def));
}
