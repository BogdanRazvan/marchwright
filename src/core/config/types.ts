import type { AilmentElement, DamageType, TriggeredEffect } from '../effects/types';
import type { StatMods, Stats } from '../stats';

/** Part of the config: objects may leave keys out, lists come whole. */
export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { readonly [K in keyof T]?: DeepPartial<T[K]> }
    : T;
export type ConfigPatch = DeepPartial<Omit<GameConfig, 'trials' | 'warlords' | 'achievements'>>;

/** One face of Pip's die (spec 0173): what it gives each chosen unit for one fight. */
export interface GodDie {
  readonly id: string;
  readonly name: string;
  /** `{path}` reads this face's own numbers. */
  readonly text: string;
  readonly stats?: StatMods;
  readonly fullMana?: true;
  /** A shield of this % of its max health, all fight. */
  readonly shieldPct?: number;
  /** The nearest enemy starts stunned this long. */
  readonly stunSec?: number;
  /** An enemy it leaves under this % of its health dies (never an act boss). */
  readonly executePct?: number;
}

/** One trial (spec 0162): its twist as a config patch, and the twist in words. */
export interface TrialDef {
  readonly name: string;
  /** `{path}` reads the config with the twist, `{was:path}` the one before it (see `trialText`). */
  readonly text: string;
  readonly patch: ConfigPatch;
}

export type WarlordId = string;

/** How a warlord changes the counting of your factions (spec 0163). */
export interface TraitRule {
  /** A faction with at least `from` of your lines counts `plus` more, unless that would lose its bonus. */
  readonly from: number;
  readonly plus: number;
}

/** Who leads a run (spec 0163): one rule bent in your favour, one against you. */
export interface WarlordDef {
  readonly id: WarlordId;
  readonly name: string;
  /** What is said of the warlord, or by one. */
  readonly line: string;
  /** Both with tokens, see `warlordText`. */
  readonly boon: string;
  readonly price: string;
  readonly patch: ConfigPatch;
  /** On each of your units in a fight. */
  readonly triggers?: readonly TriggeredEffect[];
  readonly traits?: TraitRule;
}

/** When an achievement is earned (spec 0165). Every part given must hold. */
export type AchievementRule =
  /** The boss of `act` (counted from 1), or of any; begun at `health` or less; with all you fielded still up. */
  | {
      readonly kind: 'bossBeaten';
      readonly act?: number;
      readonly health?: number;
      readonly allStanding?: true;
    }
  | {
      readonly kind: 'runWon';
      readonly warlord?: WarlordId;
      readonly trial?: number;
      readonly noLoss?: true;
    }
  | { readonly kind: 'unitStars'; readonly stars: number }
  /** A won fight with `units` of at least `stars` still standing. */
  | { readonly kind: 'veterans'; readonly units: number; readonly stars: number }
  | { readonly kind: 'itemBuilt'; readonly tier: number }
  | { readonly kind: 'relic' }
  | { readonly kind: 'fullFaction' }
  | { readonly kind: 'gold'; readonly gold: number }
  /** Daily runs played to the end, on this many days. */
  | { readonly kind: 'dailies'; readonly days: number };

export interface AchievementDef {
  /** Steam's name for it: permanent. */
  readonly id: string;
  readonly name: string;
  /** With tokens, see `achievementText`. */
  readonly description: string;
  readonly rule: AchievementRule;
}

/** Every tunable number not owned by a specific content entry. One instance in src/content/config.ts. */
export interface GameConfig {
  /** In order: trial n plays with the first n (spec 0162). */
  readonly trials: readonly TrialDef[];
  readonly warlords: readonly WarlordDef[];
  readonly achievements: readonly AchievementDef[];
  readonly battle: {
    /**
     * On a boss (spec 0153), stun, sleep, root and silence last this many times as long, and an enemy's stat
     * cuts are this many times as strong. Ailments (burn, frost, poison, bleed, hex) stay whole.
     */
    readonly bossDebuffMult: number;
    /** Health marks (% of max) at which a boss's second and third skills join (spec 0153). */
    readonly bossPhasesPct: readonly number[];
    /** Seconds into the fight a boss first uses its opening skill (spec 0153). */
    readonly bossFirstUseSec: number;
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
    /** What a new shield adds on a unit that still has one (spec 0134): 0.5 is half. 1 turns the rule off. */
    readonly shieldOnShieldMult: number;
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
      | 'healingTakenMult'
      | 'damageTakenMult'
      | 'perHexStackPct'
      | 'hexGuardPct'
      | 'wallPct'
      | 'wallCap'
      | 'vsEngagedPct'
      | 'startingMana'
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
  /** Detours off the lanes (spec 0096). */
  readonly detours: {
    /** How many an act map gets, at least and at most. */
    readonly perAct: readonly [number, number];
    /** Health the rough road into a detour costs. */
    readonly roughHealth: number;
    /** The bot takes a detour only with more health than this. */
    readonly botMinHealth: number;
  };
  /** Fight events (spec 0095): a traveler or the weather at the start of a fight. */
  /** The god factions (spec 0173). */
  readonly gods: {
    /** Gods drawn for each run: only these can appear in it. */
    readonly perRun: number;
    /** Stars a unit needs to be chosen. */
    readonly stars: number;
    /** The first act (1, 2 or 3) their event can come in. */
    readonly fromAct: number;
    /** The event comes for sure once an act; after that, the chance that an event is this one again. */
    readonly returnChance: number;
    /** Gold for the first, second, third... unit chosen in a run; the last price stays. */
    readonly prices: readonly number[];
    /** The faces of Pip's die. */
    readonly dice: readonly GodDie[];
  };
  readonly fightEvents: {
    /** The first run floor a fight may open with one: a run's opening fight has none. */
    readonly fromFloor: number;
    /** Chance a battle or elite place opens with one. */
    readonly chance: number;
    /** A traveler's price on top of his unit's cost, in gold. */
    readonly travelerFee: number;
    /** Gold for winning with the traveler on the enemy side. */
    readonly travelerBounty: number;
    readonly storm: { readonly everySec: number; readonly hitPct: number };
    readonly wind: { readonly movePct: number };
    readonly rain: { readonly rangedPct: number };
  };
  /** The daily run's score (spec 0164): points for each floor, battle won and, once won, the win and each health left. */
  readonly daily: {
    readonly score: {
      readonly floor: number;
      readonly battle: number;
      readonly victory: number;
      readonly health: number;
    };
  };
  readonly run: {
    /** The most health a run can hold (spec 0059 step 1). */
    readonly health: number; // 100
    /** Health a run opens with (spec 0162); `health` stays the most it can hold. */
    readonly startingHealth: number;
    /** Extra percent of health and attack damage on generated enemies (spec 0162): all of them, elites, and act bosses with their escorts. */
    readonly enemyPct: { readonly all: number; readonly elite: number; readonly boss: number };
    /** Warlords to pick from at the start (spec 0163); the next six are only ever changed by one. */
    readonly warlordOffers: number;
    /** Added to the board's size at every floor. */
    readonly boardSlots: number;
    /** Extra percent of health and attack damage on your own units. */
    readonly unitPct: number;
    /** Health a won fight on the march gives back. */
    readonly healOnWin: number;
    /** Gold a fight on the march adds: 1 for every `per` held going in, at most `max`. */
    readonly interest: { readonly per: number; readonly max: number };
    /** The tier of the random item a run starts with; 0 for none. */
    readonly startingItemTier: number;
    /** Fights a board blessing lasts (a shrine, a drill, the rest site's Drill), spec 0108. */
    readonly blessingFights: number;
    /**
     * Health a lost fight costs: `floorBase[actFloor - 1] + actAdd * act + perStar * surviving enemy
     * stars`, at most `cap`, times `eliteMult` on an elite, rounded up. A simultaneous wipe counts every
     * enemy as fallen.
     */
    readonly loss: {
      /** Per floor of an act (1-based floor - 1); past the end, the last entry. */
      readonly floorBase: readonly number[];
      /** Added to every floor base per act after the first. */
      readonly actAdd: number;
      readonly perStar: number;
      /** The most one lost fight costs before the elite multiplier (2026-12-13: no single loss sinks a run). */
      readonly cap: number;
      readonly eliteMult: number;
      readonly goldOnLoss: boolean;
      /** 'endRun' = losing to the boss ends the run regardless of health; 'retry' = take the loss and refight. */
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
    /**
     * The run pool (spec 0032): lines per rarity [common, rare, unique, legendary] keyed by the number of
     * factions in a run; `fiveFrom` unlocked factions give 5 a run, fewer give 4; `tries` redraws for the
     * minimums and the class guarantee.
     */
    readonly pool: {
      readonly counts: Readonly<Record<number, readonly number[]>>;
      readonly fiveFrom: number;
      readonly tries: number;
    };
  };
  readonly units: {
    /** Identical units that combine into one evolution (one star higher). */
    readonly mergeCount: number; // 3
    /** The same for 1 star units, which the Drillmaster needs fewer of (spec 0163). */
    readonly firstMergeCount: number; // 3
    /** Highest star count: a unit at this many stars no longer evolves. */
    readonly maxStars: number; // 4
    /**
     * Rarity names, index 0 = rarity 1 (common). Rarity is how likely a character is to be offered;
     * evolved characters keep their base character's rarity.
     */
    readonly rarities: readonly string[];
    /** Gold per point of unit cost (inn prices and selling). */
    readonly goldPerCost: number;
    /** Sell refund = cost * goldPerCost * this (1: a unit sells for what it cost, 2026-12-07). */
    readonly sellRefund: number;
  };
  readonly economy: {
    readonly battleGold: number;
    readonly eliteGold: number;
    /** The tier of the item an elite win gives; a site's lord gives `lordTierBonus` more (spec 0071). */
    readonly eliteItemTier: number;
    /** Items to pick one from after an elite on the march (spec 0161); 1 or less: one is picked for you. */
    readonly eliteItemChoices: number;
    /** Each time a unit reaches `stars` it brings an item of `tier`, at most `perAct` an act (spec 0161). */
    readonly trophy: { readonly stars: number; readonly tier: number; readonly perAct: number };
    /** On the march, every this many won plain battles one also gives an item of `battleItemTier`; 0: never. */
    readonly battleItemEvery: number;
    readonly battleItemTier: number;
    /** Gold for beating each act's boss (spec 0153), by act; the last act's pays none. */
    readonly bossGold: readonly number[];
    /** The tier of the item on each act's boss prize (spec 0153); 0: no prize screen. */
    readonly bossItemTier: readonly number[];
    /**
     * Offer odds per floor index (0-based): weights by rarity, index = rarity - 1 (one weight per
     * entry of `units.rarities`). Each offered slot rolls a rarity, then a 1 star character of it;
     * rarities with no characters are skipped. Higher rarities become likelier further up the act.
     * The starting draft uses floor 1's odds.
     */
    readonly rarityOdds: readonly (readonly number[])[];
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
      /** More on a loss that follows another loss (spec 0098): the second in a row and after. */
      readonly lossStreakGold: number;
    };
  };
  readonly rest: {
    /** Health a rest heals, up to `run.health`. */
    readonly heal: number;
    readonly boardBoostPct: { readonly maxHp: number; readonly attackDamage: number };
  };
  /** Places on the map (spec 0059). Each step adds its own. */
  readonly places: {
    readonly quest: {
      /** Quests a quest place offers. */
      readonly offers: number;
    };
    readonly prisoner: {
      /** Ransom in gold by the prisoner's rarity (1-based index into units.rarities, so index 0 = common). */
      readonly ransom: readonly number[];
      /** The guards' budget over the floor's battle budget. */
      readonly guardMult: number;
      /** Board units of the guards' faction that let you take the prisoner free. */
      readonly passNeed: number;
    };
    readonly encounter: {
      /** Bribe = the floor's battle pay (`winGold`) times this, rounded (at least 1 gold). */
      readonly bribeMult: number;
      /** Gold for a won duel when the champion carries no item. */
      readonly duelGold: number;
      /** A band's duel is this many of yours against as many of theirs; each band rolls one (spec 0087). */
      readonly duelSizes: readonly number[];
      /** A won band fight pays the floor's battle reward times this. */
      readonly fightMult: number;
      /** Board units of the band's faction a Join needs. */
      readonly joinNeed: number;
      /** A wound's health change in battle, in % (negative). */
      readonly woundHpPct: number;
      /** Floors a wound lasts when its unit fights no battle. */
      readonly woundFloors: number;
    };
    /** Spec 0099: the inn on the fixed floors the muster had. */
    readonly inn: {
      /** A hot meal: health it heals and its gold price. It can be bought any number of times. */
      readonly meal: { readonly heal: number; readonly price: number };
      /** One star units on offer (at their cost), components (at `componentPrice`), tier 2 items. */
      readonly units: number;
      readonly components: number;
      readonly componentPrice: number;
      readonly items: number;
      /** Gold price of each tier 2 item. */
      readonly itemPrice: number;
      /** Gold price of the one board slot each inn sells. */
      readonly slotPrice: number;
    };
    /** Spec 0172: how many items one tier higher a smith lets you pick from. */
    readonly smithy: { readonly choices: number };
    /** Spec 0106: a treasure chest rolls a rarity, then offers items of that rarity or a gold pile. */
    readonly treasure: {
      /** Chance weight of each chest rarity, index = item tier - 1 (common, rare, unique, legendary). */
      readonly rarityWeights: readonly number[];
      /** Gold in the chest's gold pile, by the same index. */
      readonly gold: readonly number[];
      /** Items of the chest's rarity to pick from. */
      readonly choices: number;
    };
    /** Spec 0059 step 4. */
    readonly bounty: {
      /** Beating the target pays this gold and an item of `itemTier`, on top of the elite's own reward. */
      readonly gold: number;
      readonly itemTier: number;
      /** Losing to the target, or passing its floor, costs this gold (or all you have if less). */
      readonly forfeit: number;
    };
    readonly siege: {
      /** Each fight's budget (the wall, the courtyard, the keep) over the floor's battle budget (spec 0104). */
      readonly fightBudget: readonly [number, number, number];
      /**
       * The courtyard's budget in a siege of the first act up to `untilFloor` (its local floor), in place of
       * `fightBudget[1]`: an early team is small and all 1 star, and the ring reaches its back line.
       */
      readonly earlyCourtyard: { readonly untilFloor: number; readonly budget: number };
      /** Gold for winning all three fights. */
      readonly prizeGold: number;
      /** The prize's item card is of this tier. */
      readonly itemTier: number;
      /** A climb up a ladder takes this many times as long as a step (spec 0097, 0104). */
      readonly climbMoveCost: number;
      /** The wall's ladder columns (spec 0104). */
      readonly ladders: readonly number[];
      /** Pathing cost added to a climb onto a busy ladder, so waiters spread out. */
      readonly busyLadderCost: number;
      /** The castle's two arrow towers: whose attack they shoot, and how much of its damage. */
      readonly tower: { readonly unit: string; readonly damagePct: number };
      /** Your catapult behind the lines. */
      readonly catapult: { readonly unit: string; readonly damagePct: number };
      /** The lord's extra health and attack damage in %, on top of the floor's scaling. */
      readonly lordBonusPct: number;
    };
    /** The Fighting Pit (spec 0105). Rows apply from act floor `from` on, the last one that fits. */
    readonly pit: {
      /** Table sizes, one picked per visit: fighters and items (even counts, half to each side). */
      readonly fighters: readonly number[];
      readonly items: readonly number[];
      /** Bets you may place; 0 (watching) is always allowed. A win pays `bet × payMult`. */
      readonly bets: readonly number[];
      readonly payMult: number;
      /** Gold your side's fight pays on top of the bet, like a battle's (2026-12-13): no visit pays nothing. */
      readonly purse: { readonly win: number; readonly loss: number };
      readonly stars: readonly { readonly from: number; readonly stars: number }[];
      /**
       * The fighters' rarities, one pair rolled per visit: neighbours only (common with rare, rare with
       * unique, unique with legendary), so the table never mixes a common with a unique.
       */
      readonly rarityPairs: readonly (readonly [number, number])[];
      /** Each pair's weight (same order as `rarityPairs`) from an act floor on: early floors lean low. */
      readonly pairWeights: readonly { readonly from: number; readonly weights: readonly number[] }[];
      readonly itemTier: readonly { readonly from: number; readonly tier: number }[];
      /**
       * The opponent: weight of what a pick denies you, and the noise on each pick's score (0 to 1). One
       * setting when it picks first and one when it picks second, as the first pick is worth about 10 points.
       */
      readonly ai: { readonly first: PitAi; readonly second: PitAi };
    };
    /** The hoard at the end of a risky branch (spec 0060). */
    readonly hoard: {
      /** Gold prize: `gold + goldPerFloor × act floor`, rounded. */
      readonly gold: number;
      readonly goldPerFloor: number;
      /** Item prize: a pick of `itemChoices` items of this tier. */
      readonly itemTier: number;
      readonly itemChoices: number;
      /** Unit prize: a unit of this rarity (spec 0107). */
      readonly unitRarity: number;
      /** How often each prize is rolled when the map is made. */
      readonly prizeWeights: { readonly gold: number; readonly item: number; readonly unit: number };
    };
    /** The minigames (spec 0059 step 5); the numbers live in src/content/minigames.ts. */
    readonly minigame: MinigameConfig;
  };
}

/** Minigame numbers (spec 0059 step 5). */
export interface MinigameConfig {
  /** No single visit pays more gold than this (a won bet's stake back not counted). */
  readonly maxGold: number;
  readonly wager: {
    /** Bets on offer, at most your gold. */
    readonly bets: readonly number[];
    /** A won bet pays back bet × this, on either band. */
    readonly payMult: number;
    /** Gold on top of the bet, as the pit's draft pays; a draw pays `loss`. */
    readonly purse: { readonly win: number; readonly loss: number };
    /**
     * How the two bands are evened out: `trials` fights a pair find the percent of health and attack the
     * weaker one needs, moving by `step` at first, then `checks` fresh fights measure the split. Up to
     * `pairs` are rolled until one is `within` of even (0.1: 40 to 60%), else the closest is taken.
     */
    readonly match: {
      readonly pairs: number;
      /** The bands' budget, as a share of a fight on that floor. */
      readonly budgetMult: number;
      readonly trials: number;
      readonly step: number;
      readonly checks: number;
      readonly within: number;
    };
  };
  /**
   * Bones (spec 0110): each face adds gold and bones; `bust` bones lose the pot; the pot pays up to `maxGold`
   * (this game's own cap).
   */
  readonly bones: {
    readonly faces: readonly { readonly gold?: number; readonly bones?: number }[];
    readonly bust: number;
    readonly maxGold: number;
  };
  /** Memory of the fallen: unit pairs, tries of 2 flips, gold a pair, the entry fee; all pairs win a 1 star copy of one. */
  readonly memory: {
    readonly pairs: number;
    readonly tries: number;
    readonly goldPerPair: number;
    readonly fee: number;
  };
  /** Catapult (spec 0110): shots, the strongest wind either way, and the gold the first hit wins (it ends the game). */
  readonly catapult: { readonly shots: number; readonly wind: number; readonly gold: number };
  /** Spec 0111: each game's own numbers (see its file under `src/core/minigames/`). */
  readonly dice: { readonly rounds: number; readonly gold: number };
  readonly axes: {
    readonly throws: number;
    readonly gold: number;
    readonly allGold: number;
    readonly rivals: number;
    /** Two axes closer than this, in degrees, touch. */
    readonly gap: number;
    /** The first throw's turn time and how much faster each next one is, in ms. */
    readonly periodMs: number;
    readonly speedUpMs: number;
  };
  /** Spot the odd soldier: rounds, soldiers a round, seconds they show before hiding, gold a round found. */
  readonly soldiers: {
    readonly rounds: number;
    readonly count: number;
    readonly seconds: number;
    readonly gold: number;
  };
  /**
   * Pig race: the stakes on offer, the pigs' odds (a win pays stake × odds; the long shots win less often),
   * their names (shuffled onto the odds), the race's length in seconds and when the winner crosses (a share of it).
   */
  readonly pigs: {
    readonly stakes: readonly number[];
    readonly odds: readonly number[];
    readonly names: readonly string[];
    readonly seconds: number;
    readonly winAt: number;
  };
  /**
   * Sealed auction: lots (a component, a 1 star unit, a combined item), the component's tier, what an item
   * is worth to the rivals by tier, and the share of a lot's worth each rival bids (low to high).
   */
  readonly auction: {
    readonly lots: number;
    readonly itemTier: number;
    readonly itemValue: readonly number[];
    readonly bidLow: number;
    readonly bidHigh: number;
  };
  /** Treasure dig: a size by size field, digs, the chest's gold, coin cells and their gold, traps and their cost. */
  readonly dig: {
    readonly size: number;
    readonly digs: number;
    readonly chestGold: number;
    readonly coins: number;
    readonly coinGold: number;
    readonly traps: number;
    readonly trapGold: readonly number[];
  };
  readonly tower: {
    readonly stones: number;
    readonly gold: number;
    /** The foundation's width, as a share of the tower's span; each stone starts this wide. */
    readonly baseWidth: number;
    /** The first stone's slide across in ms, and how much faster each next one is. */
    readonly periodMs: number;
    readonly speedUpMs: number;
    /** A stone narrower than this share of the tower's width falls: the stack ends. */
    readonly minWidth: number;
  };
  /**
   * Beacon mirrors: a size by size grid, its towers and the gold per lit one, the mirrors (more than the beam
   * needs) and stone walls, the fewest turns a layout may need, the most, and the spare turns on top.
   */
  readonly mirrors: {
    readonly size: number;
    /** Seconds to light the beacon; when they run out the towers lit then pay. */
    readonly seconds: number;
    readonly towers: number;
    readonly gold: number;
    readonly mirrors: number;
    readonly walls: number;
    readonly minTurns: number;
    readonly maxTurns: number;
    readonly spare: number;
  };
  /** Star map: stars in the sign, decoys near its lines, how long the lines show, gold per line and for all. */
  readonly stars: {
    readonly count: number;
    readonly decoys: number;
    readonly showMs: number;
    readonly gold: number;
    readonly allGold: number;
  };
  /**
   * Tilt maze: a size by size board, gold per coin and for the exit, walls, coins, the fewest and most tilts the
   * exit may need, and the spare tilts on top.
   */
  readonly maze: {
    /** Seconds to tilt; when they run out the coins taken so far pay, not the exit. */
    readonly seconds: number;
    readonly size: number;
    readonly coinGold: number;
    readonly exitGold: number;
    readonly walls: number;
    readonly coins: number;
    readonly minTilts: number;
    readonly maxTilts: number;
    readonly spare: number;
  };
}

/** One element's rules (spec 0055). */
export interface AilmentRule {
  /** Most stacks one target can hold. */
  readonly cap: number;
  /** Every application resets the pile to this length; when it runs out, every stack drops. */
  readonly durationSec: number;
  readonly damageType: DamageType;
  /** Poison: what every stack deals a second, whoever added it; its effects say stacks only. */
  readonly dps?: number;
  /** Each stack's slow, in percent (negative). */
  readonly perStack: {
    readonly attackSpeed: number;
    readonly moveSpeed: number;
    /** Hex (spec 0115): percent less healing and shields received, per stack (negative). */
    readonly healingTakenPct?: number;
    /** Hex (spec 0115): percent more damage taken, per stack. */
    readonly damageTakenPct?: number;
  };
  /** Bleed: damage is multiplied by this while the target travels between cells. */
  readonly movingMult?: number;
  /** Frost: a target counts as chilled (Hew, Shatter, Fimbulwinter) from this many stacks. */
  readonly chilledAt?: number;
}

/** How the Fighting Pit's opponent drafts (spec 0105). */
export interface PitAi {
  readonly counterWeight: number;
  readonly noise: number;
}
