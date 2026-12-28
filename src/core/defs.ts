import type { LayoutDef } from './terrain';
import type { DamageType, Effect, EffectStep, TriggeredEffect } from './effects/types';
import type { AbilityId, ActId, EventId, ItemId, Scalar, TraitId, UnitId } from './ids';
import type { BaseStats, StatMods } from './stats';

/** Content definitions. Data lives in src/content; these types are what the engine consumes. */

/**
 * What a unit does for the team: deals damage, soaks hits, keeps allies up, locks enemies down or
 * brings extra bodies. A label only: styles never reach battles, offers, synergies or saves.
 */
export type BattleStyle = 'dps' | 'tank' | 'support' | 'disabler' | 'summoner';
/** Every battle style, in display and sort order. */
export const BATTLE_STYLES: readonly BattleStyle[] = ['dps', 'tank', 'support', 'disabler', 'summoner'];

/** The shape of a basic attack (spec 0045). */
export type AttackShape =
  | { readonly kind: 'line' }
  | {
      readonly kind: 'splash';
      readonly radius: number;
      readonly delaySec?: number;
      /** Damage (%) to enemies on the outer ring (distance = radius, radius 2 or more); absent: full. */
      readonly edgePct?: number;
    };

export interface UnitDef {
  readonly id: UnitId;
  readonly name: string;
  readonly faction: TraitId;
  /**
   * Its class (spec 0030): a second trait, crossing factions (Vanguard, Blade, Mystic, Marksman). Every
   * unit a player can field has one, kept through its evolutions; summons and bosses may have none.
   */
  readonly class?: TraitId;
  /** One or more, no repeats, in the order the character file lists them; the first is its main job. */
  readonly styles: readonly BattleStyle[];
  /**
   * How many times the unit has evolved, plus one: 1 to config.units.maxStars. Only 1 star units are
   * ever offered; higher stars come from evolving (mergeCount of one unit make one of the next).
   * Ability numbers given per level are per star.
   */
  readonly stars: number;
  /**
   * How likely the unit is to be offered: 1-based index into config.units.rarities (common, rare,
   * unique, legendary). Evolved units keep their base unit's rarity.
   */
  readonly rarity: number;
  /**
   * Value in recruit points. For commons this is the price (they differ in power and cost); for
   * evolved units it is their worth for selling and enemy budgets.
   */
  readonly cost: number;
  /**
   * How it picks whom to attack (spec 0003 and 0004). 'nearest' (default): the nearest enemy in
   * reach (ties: a random one), else the nearest. 'farthestInReach': the farthest enemy in reach. 'rangedFirst': the nearest
   * ranged enemy, else as 'nearest'. 'allies': its attacks heal allies instead (melee allies in
   * reach first); it never attacks enemies and taunts don't move it. 'randomShot' (spec 0045): every
   * shot at a new random enemy it can hit, never the nearest one out of reach. 'lowestHp' (the Stalker):
   * the enemy in reach with the least health, picked again before every shot.
   */
  readonly targeting?:
    'nearest' | 'farthestInReach' | 'rangedFirst' | 'allies' | 'adjacentFirst' | 'randomShot' | 'lowestHp';
  /**
   * The shape of its basic attack (spec 0045); absent = a single hit on its target. 'line': a bolt from
   * it through the target to the board's edge, hitting every enemy on the way. 'splash': the target's
   * cell and every cell within `radius`; with `delaySec`, the cells are marked on the ground and the
   * blow lands that long after the shot.
   */
  readonly attackShape?: AttackShape;
  /**
   * What its basic attacks deal (spec 0054); absent = physical. Mystics attack with magic (set by the
   * content from the class), a few units with pure damage that no armor or resist reduces.
   */
  readonly attackDamageType?: DamageType;
  /** Top of its line below max stars on purpose (the templars stop at 3): no upgrade expected. */
  readonly lineEnds?: boolean;
  /** Units this one can evolve into when mergeCount copies combine (one star higher). The player picks one. */
  readonly evolvesInto: readonly UnitId[];
  readonly stats: BaseStats;
  readonly ability: AbilityId;
  /** Meta-progression seam: pools filter on this. */
  readonly unlocked: boolean;
  /** Evolved units' path: an innate passive (stats and triggered effects) on top of the ability. */
  readonly passive?: PassiveDef;
  /**
   * An act boss's skills (spec 0153): exactly five. A fight uses three of them (`BattleUnitSetup.skills`), one
   * more at each health mark. A boss with skills has no mana, no other cast and no passive.
   */
  readonly bossSkills?: readonly BossSkill[];
  /** Counts for no faction and gets no trait bonus, on either side (spec 0153, the Cinder Husk). */
  readonly unaligned?: true;
  /**
   * 'enemy' = never offered to the player (bosses, act-specific monsters).
   * 'summon' = only created mid-battle by a summon effect (turrets); never offered or bought.
   */
  readonly pool: 'player' | 'enemy' | 'summon';
}

/** A unit's innate passive. `description` uses the same template rules as traits (`{t.s.e}`). */
/** The Chess Court's pieces (spec 0127). */
export type PieceKind = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king';

export interface PassiveDef {
  /** Path id (e.g. 'bastion'); the look and the evolution card use it. */
  readonly id: string;
  readonly name: string;
  /** One line on how the path plays (shown on the evolution choice). */
  readonly role: string;
  readonly description: string;
  readonly stats?: StatMods;
  readonly triggers?: readonly TriggeredEffect[];
  /**
   * Catch the fallen (spec 0044): the first this many allies that would die this fight are held at 1
   * health, lifted out of reach for a moment and set down beside the unit.
   */
  readonly catches?: Scalar;
  /** Run on an ally when it is set down after a catch (the catcher owns them; the ally is the event target). */
  readonly onCatch?: readonly EffectStep[];
  /**
   * Eject (spec 0112, the Steam Knight): when it dies, `unit` takes its place (no items, no cell slot) and
   * keeps its side in the fight; `steps` run as that unit's. With `rebuild`, after `sec` alive that unit
   * climbs back into the machine at `hpPct`% health, once a fight.
   */
  readonly eject?: {
    readonly unit: UnitId;
    readonly steps?: readonly EffectStep[];
    readonly rebuild?: { readonly sec: number; readonly hpPct: number };
  };
  /** Run when damage breaks a shield this unit made (spec 0112); the shielded unit is the event target. */
  readonly onShieldBreak?: readonly EffectStep[];
  /**
   * Martyr's Oath (spec 0046): this share (0..1) of the damage an enemy deals to an ally within `radius`
   * is taken off before the ally's defences and dealt to the unit instead. Once a fight, at `atPct` of
   * its health or a lethal blow, it is untouchable for `durationSec`, then heals the allies beside it by
   * `healShare` (0..1) of everything it took for them.
   */
  /**
   * Grave Mark (spec 0050, the Bone Archer): an enemy that dies carrying its `grave_mark` rises as `unit`
   * on its side, at most `maxRisen` of them alive at once.
   */
  /** `hunt` (spec 0166, Deadeye): the skeletons it raised go for enemies with its mark first. */
  /** `arrows` (the Wraith Archer): every basic attack of the skeletons it raised also does this to its target. */
  readonly graveMark?: {
    readonly unit: UnitId;
    readonly maxRisen: Scalar;
    readonly hunt?: true;
    readonly arrows?: Effect;
  };
  /**
   * Grave Robber (spec 0050, the Gravedigger): a non summon death within `radius` raises `unit` beside the
   * dead, at most `maxMinions` of its own alive at once; its `summon` of that unit obeys the same cap.
   */
  readonly graveRobber?: {
    readonly unit: UnitId;
    readonly radius: number;
    readonly maxMinions: Scalar;
    /** Deaths within this many cells of one of his minions count too (spec 0166). */
    readonly minionRadius?: number;
  };
  /**
   * Shatter (spec 0049, the Fimbul King): while it lives, a chilled enemy its team leaves under this
   * percent of its health dies at once. Never bosses or statues.
   */
  readonly shatterBelowPct?: number;
  /**
   * Stolen Strength (spec 0136, the Barrow Wight): the attack damage its own weakening buffs take from an enemy
   * is added to its own until the battle ends. Each theft counts apart.
   */
  readonly stolenStrength?: true;
  /** With `stolenStrength`: the team's summons on the board gain this % of each theft too (spec 0166, the Wight Lord). */
  readonly strengthShare?: Scalar;
  /** Noon (spec 0114, the Sun Priestess): healing she gives past full health becomes a shield for this long. */
  readonly overflowShieldSec?: number;
  /**
   * When it would die, its nearest living summon breaks instead: it takes that cell with `hpPct`% of its health, at most
   * `times` a fight (spec 0166, the Shattered One).
   */
  readonly standIn?: { readonly hpPct: Scalar; readonly times: number };
  /**
   * Reassemble and Phylactery (spec 0052): the first time it would die each fight it goes down instead,
   * a bone pile (or phylactery) that `hits` hits break; unbroken after `sec` it stands up at `hpPct`% health.
   */
  readonly reassemble?: {
    readonly hits: Scalar;
    readonly sec: number;
    readonly hpPct: number;
    readonly look: 'pile' | 'phylactery';
    /** Each unit that dies while it is down, friend or foe, brings it back this much sooner (the Necromancer). */
    readonly soonerSec?: number;
    /** Each second it is down, enemies next to it get this ailment (spec 0166, the Ghast). */
    readonly rot?: Extract<Effect, { type: 'ailment' }>;
    /** Enemies that hit it join its chain (spec 0166, the Archlich). */
    readonly chain?: Extract<Effect, { type: 'soulChain' }>;
  };
  /**
   * Dragon's Hoard (spec 0122): when the team's egg hatches, the dragon gets `pct`% more health and attack
   * damage for each unit with it (at that unit's stars).
   */
  readonly hoard?: { readonly pct: Scalar };
  /** Foreseen (spec 0125, the Chronicler): its basic attacks can't be dodged or blocked. */
  readonly sureShot?: true;
  /** Throat Cutter (spec 0166, the Pale Stalker): a critical hit takes the target's whole shield off first. */
  readonly critStripsShield?: true;
  /**
   * The Dreamwalkers (spec 0126): `seesBoth`, while awake it picks targets in the waking world and the Dream alike
   * (every Dreamwalker: they walk between the worlds); `wakeful` never sleeps and never steps into the Dream (the
   * Dream Knight and the Insomniac stay in the waking world); `vsSleepersPct`, this % more damage on a sleeping enemy.
   */
  /** `echoPct` (spec 0166, The Unsleeping): this % of what it deals to a sleeper lands again, as pure damage, on waking. */
  readonly dreamer?: {
    readonly seesBoth?: true;
    readonly wakeful?: true;
    readonly vsSleepersPct?: number;
    readonly echoPct?: number;
  };
  /**
   * The Chess Court (spec 0127): the piece it moves as while its team's `chess` trait is active. A pawn with
   * `promotePct` is promoted when it reaches the enemy's back row (trait or not): it moves as a queen from then on,
   * and its max health and attack damage grow by that % (the health it gains comes with it). `noAttack`: it never
   * makes a basic attack nor walks (the King). `promoteCalls` (spec 0166): his promotion calls this unit to his own back row.
   */
  readonly piece?: {
    readonly kind: PieceKind;
    readonly promotePct?: number;
    readonly promoteCalls?: UnitId;
    readonly noAttack?: true;
  };
  /**
   * The wolf form (spec 0120, the Moonbound): the first time its health drops under `atPct`% of its max it
   * turns, once a fight: it heals `healPct`% of its max health, `stats` join its own, its range becomes 1
   * (no minimum), and its `onTransform` triggers fire. A `transform` effect turns it early. With `ability`
   * (spec 0121) it casts that one from then on instead of its own.
   */
  readonly wolf?: {
    readonly atPct: number;
    readonly healPct: Scalar;
    readonly stats: StatMods;
    readonly ability?: AbilityId;
  };
  readonly oath?: {
    readonly share: Scalar;
    readonly radius: number;
    readonly lastStand: { readonly atPct: number; readonly durationSec: Scalar; readonly healShare: Scalar };
  };
}

/** One of a boss's five skills (spec 0153): used on its own timer once it has joined the fight. */
export interface BossSkill {
  /** Unique on the unit. */
  readonly id: string;
  /** The banner and the inspector show it, once used. */
  readonly name: string;
  /** Same template rules as an ability's. */
  readonly description: string;
  /** Seconds between uses. */
  readonly everySec: number;
  /** One use. */
  readonly steps: readonly EffectStep[];
}

/** One of an act's bosses (spec 0153), with who fights beside it and what beating it can give. */
export interface ActBoss {
  readonly unit: UnitId;
  readonly escort: readonly UnitId[];
  readonly items: readonly ItemId[];
  /** The item only this boss's prize offers (acts 1 and 2). */
  readonly relic?: ItemId;
}

export interface AbilityDef {
  readonly id: AbilityId;
  readonly name: string;
  /**
   * Tooltip template. `{s.e}` inserts step s / effect e's main number at the unit's
   * level. Numbers are never hand-typed.
   */
  readonly description: string;
  readonly steps: readonly EffectStep[];
  /**
   * Cast for free every Nth basic attack instead of with mana, without changing target (Chūnin). Fires
   * `onCast` triggers like any cast.
   */
  readonly everyAttacks?: number;
  /** Cast at most this many times a battle. */
  readonly maxCasts?: number;
}

export interface TraitThreshold {
  /** Distinct lines of this trait on the board (spec 0032). */
  readonly count: number;
  /**
   * 'atLeast' (default): active at `count` or more, until a higher threshold takes over.
   * 'exactly': active only at exactly `count` (one more or one fewer switches it off).
   */
  readonly match?: 'atLeast' | 'exactly';
  readonly appliesTo: 'members' | 'allAllies';
  readonly stats?: StatMods;
  readonly triggers?: readonly TriggeredEffect[];
  /**
   * Extra for the trait's own units, on top of the above (spec 0030). With `appliesTo: 'allAllies'`
   * this makes a mixed bonus: something for the whole team, more for the members.
   */
  readonly memberStats?: StatMods;
  readonly memberTriggers?: readonly TriggeredEffect[];
  /**
   * Unrest (spec 0050): the first `count` units of the team to die each fight rise as `guard` (it had
   * range 1) or `archer` (range 2+), summons of the team. Its risen and raised skeletons get
   * `skeletonBonusPct`% health and attack damage, by the stars of whoever raised them (spec 0132).
   */
  readonly rise?: {
    readonly count: number;
    readonly guard: UnitId;
    readonly archer: UnitId;
    readonly skeletonBonusPct?: Scalar;
  };
  /**
   * A cannon for the team (spec 0112): `unit`, a summon placed before the battle. Each cast by one of the
   * trait's units takes `reloadSec` off its wait for the next shot. It has `starPct` % more health and attack
   * damage, by the most stars any of the trait's units on the board has.
   */
  readonly cannon?: { readonly unit: UnitId; readonly reloadSec?: number; readonly starPct?: Scalar };
  /**
   * The Coven's hex (spec 0115): each ability a member casts puts `stacksPerCast` hex stacks on every
   * enemy it targets, once per enemy per cast. With `burst`, an enemy at the hex cap bursts: its stacks
   * clear, then it takes `maxHpPct`% of its max health as magic damage (`bossMult` times that on a boss).
   * With `spread`, a burst also puts `stacks` on enemies within `radius` cells; a burst those cause never
   * spreads again.
   */
  readonly hex?: {
    readonly stacksPerCast: number;
    /** Each stack's healing and damage taken, times this (a lone witch's stronger hex). Default 1. */
    readonly perStackMult?: number;
    readonly burst?: { readonly maxHpPct: number; readonly bossMult: number };
    readonly spread?: { readonly stacks: number; readonly radius: number };
  };
  /**
   * Applause (spec 0119, the Grand Carnival): each dodge by a member, each stun a member (or its summon)
   * puts on an enemy and each critical hit a member lands adds 1 to the team's crowd meter. At `need` the
   * meter empties and every living member's mana fills (an encore).
   */
  readonly applause?: { readonly need: number };
  /**
   * The Egg (spec 0122, the Dragon Cult): `unit` stands on the middle of the team's back row before the battle.
   * Each cast by one of the trait's units feeds it `feed` (and `feedEgg` effects more); full, it hatches into
   * `hatch`. Broken first, it never does.
   */
  readonly egg?: {
    readonly unit: UnitId;
    readonly hatch: UnitId;
    readonly feed: number;
    /** The dragon's extra health and attack damage in %, by the most stars any of the trait's units has. */
    readonly starPct?: Scalar;
  };
  /**
   * The Mirror Order (spec 0123): each member starts the fight with `charges` mirrors; each sends the next enemy
   * skill that would hurt it back at its caster, `pct` % of it (default 100). With `copy`, a member's next cast after an enemy's is that
   * enemy's skill instead of its own.
   */
  readonly mirror?: { readonly charges: number; readonly pct?: number; readonly copy?: boolean };
  /**
   * The Living Library (spec 0124): when a member's own skill lands on an enemy, it copies that enemy's skill as the
   * team's page; the next member to cast also casts the page, right after its own skill. A page deals, heals and
   * shields for `pagePct` % of the skill (default 100).
   */
  readonly ink?: { readonly pages: true; readonly pagePct?: number };
  /**
   * The Hourglass Monks (spec 0125): once a fight, when a member would die, every member goes back `sec` seconds
   * (place, health never lower, mana); with `enemyMana`, the enemies' mana goes back too (never up).
   */
  readonly rewind?: { readonly sec: number; readonly enemyMana?: boolean };
  /**
   * The Dreamwalkers (spec 0126): while an enemy sleeps, every member (not a `wakeful` one) is in the Dream with it.
   * At the start the `openCount` enemies with the most attack damage fall asleep for `openSleepSec`; with
   * `wakeStunSec`, a sleeper hit by a member in the Dream wakes stunned for that long; members deal `vsSleepersPct`% more
   * damage to sleepers.
   */
  /**
   * The Chess Court (spec 0127): members move as their pieces (a knight leaps in an L, a bishop slides on a
   * diagonal, a rook in a straight line, a queen both ways), each move in the time of one step. The first basic
   * attack after a piece move is a capture: `capturePct`% more damage, and with `checkStunSec` it stuns. With
   * `royalPct`, members have that % more max health and attack damage until the team's last king falls.
   */
  readonly chess?: {
    readonly capturePct: number;
    readonly checkStunSec?: number;
    readonly royalPct?: number;
  };
  /**
   * The Unlit (spec 0129): an attack made from stealth by one of the trait's units deals `strikePct`% more damage.
   */
  readonly veil?: { readonly strikePct: number };
  readonly dream?: {
    readonly openSleepSec: number;
    readonly openCount: number;
    readonly wakeStunSec?: number;
    /** Members deal this % more damage to sleepers. */
    readonly vsSleepersPct?: number;
  };
  /** What a god does with this many chosen units (spec 0173, `battle/gods.ts`). */
  readonly god?: GodRule;
  readonly description: string; // same template rules as AbilityDef, `{t.e}` over triggers
}

/** One god's rule (spec 0173), for its chosen units. */
export type GodRule =
  /** The best `items` of a chosen count twice, for `gold` each fight (`payGods`). */
  | { readonly kind: 'paid'; readonly gold: number; readonly items: number }
  /** A chosen's cast is answered by the nearest ally's own skill at `powerPct` %. */
  | { readonly kind: 'choir'; readonly powerPct: number }
  /** The first `times` stuns, sleeps, roots, pushes and pulls on a chosen land on their sender, `longer` times as long. */
  | { readonly kind: 'mountain'; readonly times: number; readonly longer: number }
  /** The nearest chosen takes up to `items` items of each of the first `falls` allies to fall. */
  | { readonly kind: 'heir'; readonly items: number; readonly falls: number }
  /** An enemy's cast costs it `hpPct` % of its max health, times `bossShare` for an act boss. */
  | { readonly kind: 'judge'; readonly hpPct: number; readonly bossShare: number }
  /** Enemies next to a chosen gain `cutPct` % less mana. */
  | { readonly kind: 'silence'; readonly cutPct: number }
  /** Damage in the first `windowSec` comes due over `overSec` after it; a kill wipes `wipePct` % of it. */
  | {
      readonly kind: 'debt';
      readonly windowSec: number;
      readonly overSec: number;
      readonly wipePct: number;
    }
  /** Only the chosen act for the first `sec`. */
  | { readonly kind: 'dawn'; readonly sec: number }
  /** `times` a fight a killing blow turns on its dealer (an act boss loses at most `bossCapPct` %). */
  | {
      readonly kind: 'thread';
      readonly times: number;
      readonly safeSec: number;
      readonly bossCapPct: number;
    }
  /** `rolls` of the faces in `config.gods.dice`, rolled or, with `choose`, picked by the player. */
  | { readonly kind: 'dice'; readonly rolls: number; readonly choose?: boolean }
  /** The rearmost enemies are dragged `cells` toward the nearest chosen every `everySec`, and stunned. */
  | { readonly kind: 'tide'; readonly everySec: number; readonly cells: number; readonly stunSec: number }
  /** A copy of each chosen behind the enemy line, at `sharePct` % of its health and attack damage. */
  | { readonly kind: 'shade'; readonly sharePct: number };

export interface TraitDef {
  readonly id: TraitId;
  /**
   * A faction (one per unit, its people), a class (one per unit, its way of fighting; spec 0030) or a god
   * (spec 0173): no line has one, an event gives it to a unit you own (`OwnedUnit.god`).
   */
  readonly kind: 'faction' | 'class' | 'god';
  readonly name: string;
  /** One-line identity shown in the faction library (how the trait wants to be played). */
  readonly blurb?: string;
  /** Thresholds ascending; the highest met applies (not cumulative). */
  readonly thresholds: readonly TraitThreshold[];
}

export interface ItemDef {
  readonly id: ItemId;
  readonly name: string;
  /** 1 = component. Nothing may assume a max tier. */
  readonly tier: number;
  readonly stats: StatMods;
  readonly triggers?: readonly TriggeredEffect[];
  readonly description: string;
  readonly unlocked: boolean;
  /** Won from one boss only (spec 0153): no recipe, part of none, never rolled (`itemPool` skips it). */
  readonly relic?: true;
}

/** Unordered pair: [a, b] and [b, a] are the same recipe. Inputs may be any tier. */
export interface RecipeDef {
  /** Two or three items (spec 0102: Dota-like paths, e.g. a combined item plus two components). */
  readonly inputs: readonly ItemId[];
  readonly output: ItemId;
}

export type EventOutcome =
  | { readonly kind: 'gold'; readonly amount: number } // negative = cost
  /** Health lost (negative) or healed (positive, up to the run's most). */
  | { readonly kind: 'health'; readonly amount: number }
  | { readonly kind: 'item'; readonly item: ItemId }
  | { readonly kind: 'randomItem'; readonly tier: number }
  /** A random 1 star unit of this cost (price), from one faction or class when `trait` is set. */
  | { readonly kind: 'randomUnit'; readonly cost: number; readonly trait?: TraitId }
  | { readonly kind: 'boardStats'; readonly stats: StatMods } // a board blessing (spec 0108)
  // Spec 0109.
  /** A timed blessing for the board, the picked unit, or one faction's or class's units. */
  | {
      readonly kind: 'bless';
      readonly stats: StatMods;
      /** Fights it lasts; `run.blessingFights` when absent. */
      readonly fights?: number;
      /** Only the unit the choice is made with. */
      readonly picked?: true;
      /** Only units of this faction or class. */
      readonly trait?: TraitId;
    }
  /** Something that waits on the road ahead (`RunState.omens`). */
  | { readonly kind: 'omen'; readonly omen: Omen }
  /** Rolls with `chance` (0 to 1) of applying `win`, else `lose`; the result reads `lostResult` on a loss. */
  | {
      readonly kind: 'gamble';
      readonly chance: number;
      readonly win: readonly EventOutcome[];
      readonly lose: readonly EventOutcome[];
    }
  /**
   * A fight the event offers. With `foe`, the picked unit duels it (a loss wounds); else a prepare screen
   * fight against the act's units at `budgetMult` times a battle's budget. A win applies `win`.
   */
  | {
      readonly kind: 'challenge';
      readonly foe?: UnitId;
      readonly budgetMult?: number;
      readonly win: readonly EventOutcome[];
    }
  /** The picked unit is chosen by this god, for good (spec 0173). */
  | { readonly kind: 'blessGod'; readonly god: TraitId }
  /** The picked unit leaves for its gold worth plus `bonus`. */
  | { readonly kind: 'sellPicked'; readonly bonus: number }
  /** The picked unit leaves for nothing; its items go to the inventory. */
  | { readonly kind: 'losePicked' }
  /** A copy of the picked unit joins (its gold worth when there is no room). */
  | { readonly kind: 'copyPicked' }
  /** One copy of `take` you own (inventory first) is swapped for `give`. */
  | { readonly kind: 'replaceItem'; readonly take: ItemId; readonly give: readonly ItemId[] }
  /** A sealed crate shows what it holds; the event stays open. */
  | { readonly kind: 'peek' }
  | { readonly kind: 'loseRandomBenchUnit' }
  /** Loose items first, then worn ones; with a `tier`, only items of that tier. */
  | { readonly kind: 'loseRandomItem'; readonly tier?: number }
  | { readonly kind: 'nothing' }
  // Place outcomes (spec 0059 step 3); their choices are made from what the place rolled on arrival.
  /** The picked unit goes away on this quest (`src/content/quests.ts`) and comes back at the camp. */
  | { readonly kind: 'sendAway'; readonly quest: string }
  /** This unit joins the warband (board if room, else bench). */
  | { readonly kind: 'recruit'; readonly unit: UnitId }
  /** A fight the place offers: the prepare screen (prisoner, encounter) or straight to battle (duel). */
  | { readonly kind: 'fight'; readonly context: 'prisoner' | 'encounter' | 'duel' }
  /** The picked unit leaves and this one takes its place. */
  | { readonly kind: 'trade'; readonly unit: UnitId }
  // Spec 0059 step 4.
  /** Take the bounty on the elite this place's seal marks. */
  | { readonly kind: 'markTarget' };

/** Something an event leaves waiting on the road ahead (spec 0109). */
export type Omen =
  /** The next `on` fight has a team `budgetMult` times bigger; a win pays `gold` and an item on top. */
  | {
      readonly kind: 'harder';
      readonly on: 'battle' | 'elite';
      readonly budgetMult: number;
      readonly gold: number;
      readonly itemTier?: number;
    }
  /** This unit joins the enemy in your next battle or elite. */
  | { readonly kind: 'foeJoins'; readonly unit: UnitId }
  /** After each of the next `fights` march fights: gold and health change (health never below 1). */
  | { readonly kind: 'tithe'; readonly gold?: number; readonly health?: number; readonly fights: number }
  /** The next battle place is passed by: no fight, no pay. */
  | { readonly kind: 'skip' }
  /** The act boss's team fights with `pct`% less health. */
  | { readonly kind: 'bossHp'; readonly pct: number }
  /** Recruits cost `gold` more at the next `visits` recruit rows. */
  | { readonly kind: 'shopTax'; readonly gold: number; readonly visits: number };

/** A count of board units of one trait (a faction or a class). */
export interface TraitCount {
  readonly trait: TraitId;
  readonly count: number;
}

/** What a choice needs (checked, not spent). The place needs are spec 0059 step 3's. */
export interface ChoiceNeeds {
  readonly gold?: number;
  readonly items?: number;
  /** An item of this tier, loose or worn. Without one the choice's card is not shown at all. */
  readonly itemOfTier?: number;
  readonly benchUnits?: number;
  readonly factionOnBoard?: TraitCount;
  readonly classOnBoard?: TraitCount;
  /** Units owned (board and bench). */
  readonly units?: number;
  /** Units of at least `stars` owned. */
  readonly starUnits?: { readonly stars: number; readonly count: number };
  /** Room for this unit to join (bench, board, or a merge). */
  readonly room?: UnitId;
}

export interface EventChoice {
  readonly label: string;
  readonly result: string; // text shown after choosing
  /** Shown instead of `result` when the choice's fight was lost (spec 0059). */
  readonly lostResult?: string;
  readonly outcomes: readonly EventOutcome[];
  readonly requires?: ChoiceNeeds;
  /** Gold the choice spends (needed and taken), apart from its outcomes (spec 0059). */
  readonly pay?: number;
  /**
   * The choice is made with one of your units (spec 0059): `any` unit, `notLast` (never your last board
   * unit), `evolvable` (one that can still evolve, and not your last board unit), or `godless` (a 3★ unit
   * no god has chosen yet, spec 0173).
   */
  readonly pick?: 'any' | 'notLast' | 'evolvable' | 'godless';
  /** How many units a `pick` choice is made with (default 1): a band's team duel (spec 0087). */
  readonly count?: number;
  /** What losing costs the picked units, shown under the choice with a red cross (a duel's wound). */
  readonly risk?: string;
  /** A crate (spec 0109): sealed (true) hides what it holds; false once peeked. */
  readonly sealed?: boolean;
  /** What the choice wins, shown on its card as a reward row (spec 0090): gold, an item or a unit. */
  readonly reward?: { readonly gold?: number; readonly item?: ItemId; readonly unit?: UnitId };
}

/** A quest's reward when its unit comes back at the camp (spec 0059 step 3). */
export type QuestReward =
  /** The unit gains one star: the evolution choice, with nothing consumed. */
  | { readonly kind: 'evolve' }
  | { readonly kind: 'item'; readonly tier: number }
  | { readonly kind: 'gold'; readonly amount: number }
  /** Permanent, on that unit. */
  | { readonly kind: 'stats'; readonly stats: StatMods }
  /** A 1★ unit of the sent unit's faction. */
  | { readonly kind: 'recruit' }
  /** A random 1★ unit of this cost. */
  | { readonly kind: 'randomUnit'; readonly cost: number };

export interface QuestDef {
  readonly id: string;
  readonly name: string;
  /** One line on the errand. */
  readonly text: string;
  readonly acts: readonly ActId[];
  /** The act floor it is offered from. */
  readonly minFloor: number;
  readonly needs?: ChoiceNeeds;
  /** Gold spent when the unit is sent. */
  readonly cost?: number;
  readonly rewards: readonly QuestReward[];
}

/** A wandering band met at an encounter (spec 0059 step 3). */
export interface BandDef {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  /** Its people: Join needs board units of this faction. Null for mixed bands. */
  readonly faction: TraitId | null;
  /** 1★ units its members are drawn from (sized by the floor's budget). */
  readonly members: readonly UnitId[];
  /** Join: one member joins free. Trade: swap one of yours for the unit they offer. */
  readonly deal: 'join' | 'trade';
  /** What a trade band offers (1★ units); a join band offers one of its members. */
  readonly trades?: readonly UnitId[];
  /** Its champion carries a component (a duel win takes it). */
  readonly championItem?: boolean;
}

/** What a place event rolls on arrival (spec 0059; each kind is built by the step that adds its place). */
export type RollSpec =
  | { readonly kind: 'quests' }
  | { readonly kind: 'prisoner' }
  | { readonly kind: 'band' }
  | { readonly kind: 'contracts' }
  | { readonly kind: 'hoard' }
  // Spec 0109: events that roll their cards on arrival.
  | { readonly kind: 'forge' }
  | { readonly kind: 'crates' }
  /** The run's gods (spec 0173). */
  | { readonly kind: 'gods' };

/** One sealed crate of a crates event (spec 0109). */
export interface CrateDef {
  /** The card's act and look, e.g. "Open the long crate: something rattles inside". */
  readonly label: string;
  /** What it holds, shown once peeked: "15 gold". */
  readonly holds: string;
  readonly result: string;
  readonly outcomes: readonly EventOutcome[];
}

export interface EventDef {
  readonly id: EventId;
  readonly title: string;
  readonly text: string;
  /** Shown instead of `text` at a hoard emptied by a lost fight on its detour (spec 0107). */
  readonly lostText?: string;
  readonly choices: readonly EventChoice[];
  /** You may always walk away, not only when no choice can be taken. */
  readonly canLeave?: boolean;
  /** The place this event belongs to (spec 0059): only ever met there, never in an act's `eventPool`. */
  readonly place?: NodeType;
  /** What to roll on arrival; stored in the event phase so a reload shows the same offer. */
  readonly roll?: RollSpec;
  /** A crates event's contents (spec 0109), shuffled onto its crate cards on arrival. */
  readonly crates?: readonly CrateDef[];
}

export type NodeType =
  | 'battle'
  | 'elite'
  // Spec 0105: the Fighting Pit: draft and bet, or the wager game.
  | 'pit'
  | 'event'
  | 'rest'
  | 'treasure'
  | 'boss'
  // Spec 0099: an inn on a fixed floor: meals, two hires, items and a board slot for sale. No fight.
  | 'inn'
  // Spec 0161: a smithy: trades one of your items for a better one (spec 0172). No fight.
  | 'smithy'
  // Spec 0059 places, each built by its own step (weight 0 until then).
  | 'quest'
  | 'prisoner'
  | 'encounter'
  | 'bounty'
  | 'siege'
  | 'minigame'
  // Spec 0060: the prize at the end of a risky branch.
  | 'hoard'
  // Spec 0071: a dead end gate that opens a site's own small map.
  | 'excursion'
  // Spec 0096: an extra stop off a lane, down a rough road; something good or bad waits there.
  | 'detour';

/** The themes a lane may lean toward (spec 0060). */
export type LaneThemeId = 'gilded' | 'warpath' | 'wilds';
/** The flavours of a side branch (spec 0060). */
export type BranchFlavour = 'risky' | 'mystery' | 'quest' | 'calm';

/** A lane theme: its kinds rolled with `boost` times their act weight. */
export interface LaneTheme {
  readonly id: LaneThemeId;
  readonly name: string;
  readonly blurb: string;
  readonly kinds: readonly NodeType[];
  readonly boost: number;
}

/** A branch flavour: its first place, the places inside it and (risky, quest) its last place. */
export interface FlavourDef {
  readonly id: BranchFlavour;
  readonly name: string;
  readonly blurb: string;
  /** The first place's kinds, in order of preference (the first one allowed is used). */
  readonly signature: readonly NodeType[];
  /** Weighted kinds for the places between the first and the last. */
  readonly interior: Readonly<Partial<Record<NodeType, number>>>;
  /** Weighted kinds for the last place; absent means the interior weights. */
  readonly last?: Readonly<Partial<Record<NodeType, number>>>;
  /** The lane theme this flavour never joins (risky: warpath, mystery: wilds, calm: gilded). */
  readonly notOn?: LaneThemeId;
  /** Act floors the branch's first place may sit on. */
  readonly firstFrom: number;
  readonly firstTo: number;
}

export interface LanesDef {
  /** Side branches per lane, inclusive range. */
  readonly branches: readonly [number, number];
  /** Chance a branch between two lanes rejoins the neighbour lane instead of its own. */
  readonly rejoinNeighbour: number;
  /** Chance a branch between two lanes ends in a fork to both lanes. */
  readonly branchSplit: number;
  /** Crossings per neighbour pair, inclusive range. */
  readonly crossings: readonly [number, number];
  /**
   * Most floors a lane place may be from its next choice (spec 0068). A longer stretch gets a lane fork:
   * one place beside the lane for one floor, which rejoins it on the next.
   */
  readonly maxGap: number;
  /** A lane fork's place weighs battles, elites and events this much more, so fights stay the bulk of the map. */
  readonly forkFightBoost: number;
  readonly themes: readonly LaneTheme[];
  readonly flavours: Readonly<Record<BranchFlavour, FlavourDef>>;
}

/** The themes an excursion site may have (spec 0071). */
export type SiteThemeId = 'castle' | 'expedition' | 'barrow';
/** The kinds a place inside a site may be. */
export type SiteKind = 'battle' | 'elite' | 'event' | 'rest' | 'treasure';

export interface SiteTheme {
  readonly id: SiteThemeId;
  readonly name: string;
  readonly blurb: string;
  /** Site names, one drawn per site. */
  readonly names: readonly string[];
  /** Weighted kinds of the places before the lord. */
  readonly kinds: Readonly<Partial<Record<SiteKind, number>>>;
}

/** Excursions (spec 0071): dead end gates on the act map, each opening a small fogged map. */
export interface SitesDef {
  /** Gates per act, inclusive range (fewer when no free cell fits). */
  readonly gates: readonly [number, number];
  /** Depths of a site's small map, the lord's included, inclusive range. */
  readonly depth: readonly [number, number];
  /** Places per depth before the lord, inclusive range (at most 3 rows). */
  readonly width: readonly [number, number];
  /** Chance a place has a second road one depth in, when a neighbour row has a place. */
  readonly forkChance: number;
  /** Scouts you may send per site. */
  readonly scouts: number;
  /** Item tiers over the elite's that the lord's win gives, capped at the top tier. */
  readonly lordTierBonus: number;
  /** The gate card's prize line, with `{tier}` for `lordTierBonus`. */
  readonly prizeText: string;
  readonly themes: readonly SiteTheme[];
}

/** A kind the map can roll: its weight and the act floors it may appear on. */
export interface MapKind {
  readonly weight: number;
  readonly minFloor: number;
  readonly maxFloor: number;
}

export interface ActDef {
  readonly id: ActId;
  readonly name: string;
  readonly map: {
    readonly floors: number; // last floor is the boss
    /** Rows of the sideways map (the name predates spec 0058's turn); the lane map (spec 0060) needs 7. */
    readonly columns: number;
    /** Kinds rolled on floors without a fixed kind (spec 0059). Rests never follow a rest. */
    readonly kinds: Readonly<
      Partial<Record<Exclude<NodeType, 'boss' | 'treasure' | 'inn' | 'hoard' | 'excursion'>, MapKind>>
    >;
    /** Act floors with a set kind, on every lane (spec 0060). */
    readonly fixedFloors: Readonly<Record<number, NodeType>>;
    /** The three lanes, their side branches and the crossings between them (spec 0060). */
    readonly lanes: LanesDef;
    /** Excursion gates and the sites behind them (spec 0071). Absent: none. */
    readonly sites?: SitesDef;
    /**
     * Toll roads (spec 0059): each road into a treasure or prisoner is tolled with chance
     * `share`, costing `health`. Absent: none. (Gold tolls went on 2026-12-07.)
     */
    readonly tolls?: {
      readonly share: number;
      readonly health: number;
    };
  };
  /** Commons enemies are bought from; they evolve along the units' own evolution choices. */
  readonly enemyPool: readonly UnitId[];
  readonly elitePool: readonly UnitId[];
  /** The act's possible bosses (spec 0153): a run meets one of them, picked by its seed (`bossOf`). */
  readonly bosses: readonly ActBoss[];
  readonly eventPool: readonly EventId[];
  /** Battlefield terrain (spec 0036): the layouts its battles may use (default: every layout). */
  readonly terrain?: { readonly layouts: readonly string[] };
  /** Board themes (2026-12-03): a run shows one of these for the whole act, picked by its seed. */
  readonly arenas?: readonly string[];
  readonly scaling: {
    /** Enemy team budget per floor index (0-based), in unit cost (recruit point) units. */
    readonly battleBudget: readonly number[];
    readonly eliteBudgetMult: number;
    /** Units an enemy team may field over the floor's natural size (`teamSizeAt`), per floor index. */
    readonly extraUnits: readonly number[];
    /** Items an enemy team carries per floor index, of `itemTier` (2.4: four in ten tier 3, the rest tier 2); the boss floor's go to boss and escort. */
    readonly enemyItems: readonly number[];
    readonly itemTier: readonly number[];
    /** Items an elite carries over `enemyItems`. */
    readonly eliteItems: number;
    /**
     * Multiplier on enemy HP and attack damage per floor index. Hidden strength: keep it small, and make a
     * floor harder with units, stars and items the player can see (2026-12-27).
     */
    readonly enemyStatMult: readonly number[];
    /**
     * Most enemy units at 2★ or above per floor index, in a battle (2026-12-01): a fresh warband can't
     * have many evolutions yet, so early fights shouldn't either. Absent: no cap.
     */
    readonly evolvedCap?: readonly number[];
    /** Most enemy 3★ units per floor index. Absent: no cap. */
    readonly threeStarCap?: readonly number[];
    /** Extra 2★-or-above units an elite may field over `evolvedCap`. */
    readonly eliteEvolvedBonus?: number;
    /** Extra 3★ units an elite may field over `threeStarCap`. */
    readonly eliteThreeStarBonus?: number;
  };
}

export interface ContentDb {
  readonly units: Readonly<Record<UnitId, UnitDef>>;
  readonly abilities: Readonly<Record<AbilityId, AbilityDef>>;
  readonly traits: Readonly<Record<TraitId, TraitDef>>;
  readonly items: Readonly<Record<ItemId, ItemDef>>;
  readonly recipes: readonly RecipeDef[];
  readonly events: Readonly<Record<EventId, EventDef>>;
  /** Quests a quest place offers (spec 0059 step 3). */
  readonly quests: Readonly<Record<string, QuestDef>>;
  /** Bands an encounter meets (spec 0059 step 3). */
  readonly bands: Readonly<Record<string, BandDef>>;
  readonly acts: readonly ActDef[];
  /** Battlefield layouts (spec 0036). */
  readonly layouts: Readonly<Record<string, LayoutDef>>;
  /** What waits at the end of a detour (spec 0096). */
  readonly detours: Readonly<Record<string, DetourDef>>;
}

/** The outcomes a detour may have: no choice, no fight, nothing that needs a picked unit. */
export type DetourOutcome = Extract<
  EventOutcome,
  {
    readonly kind:
      | 'gold'
      | 'health'
      | 'randomItem'
      | 'randomUnit'
      | 'boardStats'
      | 'loseRandomItem'
      | 'loseRandomBenchUnit'
      | 'nothing';
  }
>;

/** One thing a detour may lead to (spec 0096). */
export interface DetourDef {
  readonly id: string;
  readonly title: string;
  readonly story: string;
  /** Good news or bad, for the dialog's tone. */
  readonly good: boolean;
  readonly outcomes: readonly DetourOutcome[];
}

/** Built once by validateContent(); lookups the engine and UI share. */
export interface ContentIndex {
  readonly db: ContentDb;
  /** Two-part recipes only (equip fusing, item on item). Key: inputs sorted and joined with '+'. */
  readonly recipeByPair: ReadonlyMap<string, ItemId>;
  /** Every recipe, by its sorted inputs joined with '+' (spec 0102). */
  readonly recipeByKey: ReadonlyMap<string, ItemId>;
  readonly buildsFrom: ReadonlyMap<ItemId, readonly ItemId[]>;
  /** What an item builds into, and the other parts that recipe needs. */
  readonly buildsInto: ReadonlyMap<
    ItemId,
    readonly { readonly others: readonly ItemId[]; readonly output: ItemId }[]
  >;
  /** Each unit's line, as the line's lowest star unit (spec 0032): bonuses count lines, not unit IDs. */
  readonly lineRoot: ReadonlyMap<UnitId, UnitId>;
}
