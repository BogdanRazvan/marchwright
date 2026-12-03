import type { AilmentElement, DamageType } from '../effects/types';
import type { Stats } from '../stats';

/** Every tunable number not owned by a specific content entry. One instance in src/content/config.ts. */
export interface GameConfig {
  readonly battle: {
    readonly ticksPerSecond: number; // 20
    readonly overtimeStartSec: number; // 30
    /** Overtime damage per second = base * growth^(seconds into overtime), true damage. */
    readonly overtimeDamageBase: number;
    readonly overtimeDamageGrowth: number;
    readonly hardCapSec: number; // safety net; reaching it is a bug, battle counts as a loss
    /** If false, range modifiers are ignored on units whose base range is 1 (melee stays melee). */
    readonly rangeModsAffectMelee: boolean;
    readonly armorConstant: number; // damage * K / (K + armor), K = 100; magic resist uses it too
    readonly manaPerAttack: number;
    /**
     * Global pace of basic attacks: attack intervals are divided by this, while basic-attack
     * damage and mana per attack are divided by it too, so damage and casts per second hold.
     * Below 1 means fewer, heavier blows.
     */
    readonly attackTempo: number;
    /** Seconds from the start of a melee swing to the hit. */
    readonly meleeWindupSec: number;
    /** Seconds from the start of a ranged shot to release, then travel time per cell. */
    readonly rangedWindupSec: number;
    readonly projectileSecPerCell: number;
    /** Seconds after a blow lands (or a shot leaves) before the unit can cast or move. */
    readonly attackRecoverSec: number;
    /**
     * Dashes are charges: the unit sprints along the board at moveSpeed × this (roots stop it,
     * slows slow it) and whatever its ability does after the dash happens when it arrives.
     */
    readonly chargeSpeedMult: number;
    /** A charge that has not arrived after this many seconds is called off. */
    readonly chargeMaxSec: number;
    /** Seconds a unit is busy after casting (no attacks or moves). */
    readonly castLockSec: number;
    /** Mana gained when hit = damageTaken / maxHp * this. */
    readonly manaPerFullHpTaken: number;
    /** Most damage a Paladin's oath total counts (spec 0046), so Judgement cannot grow without limit. */
    readonly oathAbsorbedCap: number;
    /** Attack and ability hits land within this fraction either way of their value (0.1 = 10%). */
    readonly damageSpread: number;
    readonly defaultStats: Pick<
      Stats,
      | 'turnSpeed'
      | 'minRange'
      | 'damageTakenFromOthers'
      | 'startingMana'
      | 'abilityPower'
      | 'moveSpeed'
      | 'damageReductionFlat'
      | 'dodgeChance'
      | 'doubleCastChance'
      | 'manaGainMult'
      | 'manaFromDamageMult'
      | 'magicResist'
      | 'armorPen'
      | 'magicPen'
      | 'manaRegen'
      | 'damagePerCell'
      | 'rampAttackSpeed'
      | 'rampCap'
      | 'duelDodge'
      | 'blockFirstAttacks'
      | 'reflectBlocked'
      | 'damageWhenHurt'
      | 'hitsToBreak'
      | 'reachBonus'
      | 'adjacentDamageBonus'
      | 'vsChilledPct'
      | 'lifeSteal'
      | 'decayPct'
      | 'missChance'
      | 'critChance'
      | 'critDamage'
    >;
  };
  /** Stacking ailments (spec 0055): one shared pile per element on each target. */
  readonly ailments: Readonly<Record<AilmentElement, AilmentRule>>;
  /** Battlefield terrain (spec 0036). */
  readonly terrain: {
    /** Chance a battle or elite node gets a layout (bosses never, for now). */
    readonly chance: number;
    /** Placeable cells each half of every layout must keep. */
    readonly minFreePerHalf: number;
    /** Stepping into mud takes this many times as long. */
    readonly mudMoveCost: number;
    /** Attack speed lost while standing in mud (0.15 = 15%). */
    readonly mudAttackSpeed: number;
    /** Extra dodge against ranged attacks while standing in forest. */
    readonly forestRangedDodge: number;
  };
  readonly run: {
    readonly lives: number; // 3
    readonly loss: {
      readonly livesLost: number;
      readonly goldOnLoss: boolean;
      /** 'endRun' = losing to the boss ends the run regardless of lives; 'retry' = lose livesLost and refight. */
      readonly boss: 'endRun' | 'retry';
    };
    readonly startingGold: number;
    readonly offerSize: number; // pick 1 of 3
    /** Team size at floor f (1-based) = min(max, start + floor((f - 1) / everyFloors)). */
    readonly teamSize: { readonly start: number; readonly everyFloors: number; readonly max: number };
    /**
     * Extra board slots bought with gold, on top of the natural team size. Entry i is the price of
     * the (i + 1)th extra slot; the list length is the most a player can buy.
     */
    readonly extraSlotPrices: readonly number[];
    readonly benchSize: number; // 8
    readonly itemSlots: number; // 3
  };
  readonly units: {
    /** Identical units that combine into one evolution (one star higher). */
    readonly mergeCount: number; // 3
    /** Highest star count: a unit at this many stars no longer evolves. */
    readonly maxStars: number; // 4
    /**
     * Rarity names, index 0 = rarity 1 (common). Rarity is how likely a character is to be offered;
     * evolved characters keep their base character's rarity.
     */
    readonly rarities: readonly string[];
    /** Gold per point of unit cost (shop prices and selling). */
    readonly goldPerCost: number;
    /** Sell refund = cost * goldPerCost * this. */
    readonly sellRefund: number;
  };
  readonly economy: {
    readonly battleGold: number;
    readonly eliteGold: number;
    readonly bossGold: number;
    /**
     * Offer odds per floor index (0-based): weights by rarity, index = rarity - 1 (one weight per
     * entry of `units.rarities`). Each offered slot rolls a rarity, then a 1 star character of it;
     * rarities with no characters are skipped. Higher rarities become likelier further up the act.
     * The starting draft uses floor 1's odds.
     */
    readonly rarityOdds: readonly (readonly number[])[];
    readonly componentChoices: number; // elite / treasure: 1 of 3
    /**
     * Recruiting before each battle (spec 0037): a row of units bought with gold at their cost, and
     * the battle gold that pays for it.
     */
    readonly recruit: {
      readonly offerSize: number;
      /** Gold for a fresh row. */
      readonly rerollCost: number;
      /** Extra gold on a win at floor f = min(max, base + floor((f - 1) / everyFloors)). */
      readonly winGold: { readonly base: number; readonly everyFloors: number; readonly max: number };
      /** More on an elite win. */
      readonly eliteBonus: number;
      /** Gold on a loss. */
      readonly lossGold: number;
    };
  };
  readonly shop: {
    readonly unitSlots: number;
    readonly itemSlots: number;
    readonly componentPrice: number;
    readonly rerollCost: number;
  };
  readonly rest: {
    readonly lifeRestore: number;
    readonly boardBoostPct: { readonly maxHp: number; readonly attackDamage: number };
  };
}

/** One element's rules (spec 0055). */
export interface AilmentRule {
  /** Most stacks one target can hold. */
  readonly cap: number;
  /** Every application resets the pile to this length; when it runs out, every stack drops. */
  readonly durationSec: number;
  readonly damageType: DamageType;
  /** Each stack's slow, in percent (negative). */
  readonly perStack: { readonly attackSpeed: number; readonly moveSpeed: number };
  /** Bleed: damage is multiplied by this while the target travels between cells. */
  readonly movingMult?: number;
  /** Frost: a target counts as chilled (Hew, Shatter, Fimbulwinter) from this many stacks. */
  readonly chilledAt?: number;
}
