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
     * How fast a unit turns in place to face its target before an attack or a targeted cast,
     * in degrees per second. The turn delays the strike, so an enemy behind costs attack time.
     */
    readonly turnSpeedDegPerSec: number;
    /**
     * Multipliers on the turn speed: light units turn faster, heavy ones slower. A unit's speed is
     * base × its role's × its faction's (if listed) × `boss` for act bosses.
     */
    readonly turnSpeedMult: {
      readonly roles: Readonly<Record<string, number>>;
      readonly factions: Readonly<Record<string, number>>;
      readonly boss: number;
    };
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
    readonly defaultStats: Pick<
      Stats,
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
    >;
  };
  readonly run: {
    readonly lives: number; // 3
    readonly loss: {
      readonly livesLost: number;
      readonly goldOnLoss: boolean;
      /** Recruit after a lost battle (with recruit.pointsLoss points). */
      readonly recruitOnLoss: boolean;
      /** 'endRun' = losing to the boss ends the run regardless of lives; 'retry' = lose livesLost and refight. */
      readonly boss: 'endRun' | 'retry';
    };
    readonly startingGold: number;
    readonly draftRounds: number; // 3
    /** Cost of the commons offered in the starting draft. */
    readonly draftCost: number;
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
    /** Identical units that combine into one evolution. */
    readonly mergeCount: number; // 3
    /** Rarity names by level: index 0 = level 1 (common). */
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
     * Offer odds per floor index (0-based): weights by common cost, index = cost - 1.
     * Expensive commons become likelier further up the act.
     */
    readonly costOdds: readonly (readonly number[])[];
    readonly componentChoices: number; // elite / treasure: 1 of 3
    /**
     * Post-battle recruiting: points for this round only, spent on several units from a larger
     * offer. Unspent points are lost when the player leaves the reward screen.
     */
    readonly recruit: {
      /** Points on a win at floor f = min(max, base + floor((f - 1) / everyFloors)). */
      readonly pointsWin: { readonly base: number; readonly everyFloors: number; readonly max: number };
      readonly eliteBonus: number;
      readonly pointsLoss: number;
      readonly offerSize: number;
      readonly rerollCost: number;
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
