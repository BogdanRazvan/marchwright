/** Stats every battle unit has. Base values come from UnitDef; everything else is a modifier. */
export interface Stats {
  maxHp: number;
  attackDamage: number;
  /** Attacks per second. */
  attackSpeed: number;
  /** Chebyshev distance in cells; 1 = melee. */
  range: number;
  /**
   * The closest it can reach (spec 0045): its attacks and single picks never target an enemy nearer
   * than this (Chebyshev cells). 0 = no limit. Items never change it.
   */
  minRange: number;
  /** Reduces physical damage: damage * K / (K + armor). */
  armor: number;
  /** Reduces magic damage the same way armor reduces physical. True damage ignores both. */
  magicResist: number;
  /** 0..1, share of the target's armor this unit's physical damage ignores. */
  armorPen: number;
  /** 0..1, share of the target's magic resist this unit's magic damage ignores. */
  magicPen: number;
  maxMana: number;
  startingMana: number;
  /** Cells per second. */
  moveSpeed: number;
  /**
   * Degrees per second the unit turns in place to face its target before an attack or a targeted
   * cast. The turn delays the strike, so an enemy behind costs attack time.
   */
  turnSpeed: number;
  /** Subtracted from every incoming hit after armor. */
  damageReductionFlat: number;
  /** 0..1 */
  dodgeChance: number;
  /** 0..1, chance an ability is cast a second time. */
  doubleCastChance: number;
  /** Multiplier on all mana gained (Tide). 1 = normal. */
  manaGainMult: number;
  /** Multiplier on mana gained from damage taken (Warden's Sigil). 1 = normal. */
  manaFromDamageMult: number;
  /** Mana gained per second, before manaGainMult. */
  manaRegen: number;
  /** Percent more basic-attack damage per cell between attacker and target (Rangers). */
  damagePerCell: number;
  /**
   * Multiplier on damage from attacks and abilities of anyone but the unit's own target (Knight
   * Brother: 0.4). 1 = normal.
   */
  damageTakenFromOthers: number;
  /** Multiplier on healing and shields it receives (a hex cuts it, spec 0115). 1 = normal, never under 0. */
  healingTakenMult: number;
  /** Multiplier on all damage it takes, after armor (a hex raises it, spec 0115). 1 = normal. */
  damageTakenMult: number;
  /** Percent faster attacks for each attack in a row on the same target (Chūnin), up to `rampCap`. */
  rampAttackSpeed: number;
  /** Cap on the `rampAttackSpeed` bonus, in percent. */
  rampCap: number;
  /** Extra dodge chance (0..1) while exactly one enemy is targeting the unit (Samanera Monk). */
  duelDodge: number;
  /** The first this many basic attacks from each enemy are blocked (Bhikkhu Monk). */
  blockFirstAttacks: number;
  /** Percent of a blocked attack's damage sent back to the attacker (Thera Monk). */
  reflectBlocked: number;
  /** Percent more attack damage at 0 health, scaling with health missing (Thera Monk). */
  damageWhenHurt: number;
  /** When above 0: exactly this many basic attacks break it, and nothing else hurts it (a statue). */
  hitsToBreak: number;
  /** Percent more attack damage on a target 2 or more cells away (Ashigaru). */
  reachBonus: number;
  /** Percent more attack damage on an adjacent target (Daimyo's katana). */
  adjacentDamageBonus: number;
  /** Percent less damage taken from an enemy per hex stack it carries (Old Bones, spec 0115). */
  hexGuardPct: number;
  /** Shield Wall (spec 0116): percent less damage taken for each living ally next to it, up to `wallCap`. */
  wallPct: number;
  /** Shield Wall (spec 0116): the most neighbours `wallPct` counts (0 by default: only the Legion trait gives a wall). */
  wallCap: number;
  /** Percent more attack and ability damage on an enemy that already has one of its allies next to it (spec 0116, 0117). */
  vsEngagedPct: number;
  /** Percent more basic attack damage per hex stack on the target (Carrion Eye, spec 0115). */
  perHexStackPct: number;
  /** Percent more damage from its attacks and abilities on a chilled enemy (Shatter, spec 0048). */
  vsChilledPct: number;
  /** Percent of its basic attacks' damage healed to it, doubled on a target under half health (spec 0050). */
  lifeSteal: number;
  /** Percent of its max health it loses every second, as true damage (the Barrow Host's risen crumble). */
  decayPct: number;
  /** 0..1, chance each of its own basic attacks misses (Dao Master's curse). A miss fires onMiss. */
  missChance: number;
  /** 0..1, chance each attack or ability hit is a critical hit (spec 0034). */
  critChance: number;
  /** Damage multiplier on a critical hit (1.5 = 50% more). */
  critDamage: number;
}

export type StatKey = keyof Stats;

/** Base stats a unit definition provides; the rest default from GameConfig.defaultStats. */
export type BaseStats = Pick<
  Stats,
  'maxHp' | 'attackDamage' | 'attackSpeed' | 'range' | 'armor' | 'maxMana'
> &
  Partial<Stats>;

/**
 * Modifiers. Final stat = (base + sum(flat)) * (1 + sum(raises) / 100) * each cut's (1 - cut / 100): percent
 * raises add up, percent debuffs each take their share of what is left (`pctScale` in units.ts).
 * Items use flat; traits mostly use pct.
 */
export interface StatMods {
  readonly flat?: Partial<Readonly<Stats>>;
  readonly pct?: Partial<Readonly<Stats>>;
}

/** Modifiers on a unit in a fight. */
export interface FightMods extends StatMods {
  /** Cuts from one source, like the stacks of one debuff, add up before they multiply with the others. */
  readonly source?: string;
  /** Takes back a raise the unit was given: it leaves the sum of raises, it is not a cut. */
  readonly undo?: true;
}
