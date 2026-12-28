import type { TerrainGrid } from '../terrain';
import type { BattleInput, BattleUnitSetup, SiegeStage } from '../battle/types';
import type { Cell, EventId, ItemId, NodeId, TraitId, UnitId, UnitUid } from '../ids';
import type { MapGraph } from '../map/types';
import type { RngStream } from '../rng';
import type { FightEvent, FightEventKind } from './fightEvents';
import type { StatMods } from '../stats';
import type { Omen } from '../defs';
import type { RunPool } from './pool';

// 23: the watchtower place is gone (2026-12-10); a map from an older save may still hold one.
/** Raise it when the shape of a run changes, with a step or a break in `migrations.ts` (spec 0165). */
export const RUN_STATE_VERSION = 24;

/** Where an owned unit sits. Board cells are in the player's half (see ../board.ts). */
export type Slot =
  | { readonly kind: 'board'; readonly x: number; readonly y: number }
  | { readonly kind: 'bench'; readonly index: number };

export interface OwnedUnit {
  readonly uid: UnitUid;
  readonly def: UnitId;
  readonly items: readonly ItemId[];
  /** Permanent bonuses from rest sites and events. Summed when units merge. */
  readonly bonus: StatMods;
  readonly slot: Slot;
  /**
   * Wounded in a lost duel (spec 0059 step 3): less health in battle until it fights its next battle or
   * the run reaches this floor.
   */
  readonly wounded?: number;
  /** The god that chose it (spec 0173), next to its faction and class. Lost with the unit. */
  readonly god?: TraitId;
}

/**
 * The Fighting Pit's games (spec 0105): the wager on two AI teams and the draft, fought out on the
 * battle screen and never rolled by a minigame place.
 */
export type WarbandGame = 'wager' | 'pit';
/** The panel minigames (spec 0059 step 6, spec 0110): quick games of skill or luck on a parchment panel. */
export type PanelGame = 'bones' | 'memory' | 'catapult';
/** The place games of spec 0111: each lives in its own file under `src/core/minigames/`. */
export type PlaceGame =
  'dice' | 'axes' | 'soldiers' | 'pigs' | 'auction' | 'dig' | 'tower' | 'mirrors' | 'stars' | 'maze';
/** Every minigame (spec 0059 steps 5 and 6, spec 0111). */
export type MinigameKind = WarbandGame | PanelGame | PlaceGame;
/** Panel games played for a score the UI reports (spec 0059 step 6); the others go step by step. */
export type SkillGame = Exclude<PanelGame, 'bones'>;

/** What a minigame rolled on arrival (spec 0059 step 5). */
export type MinigameSetup =
  /** Two AI sides: `sides[0]` stands on the near half, `sides[1]` on the far half. */
  | {
      readonly game: 'wager';
      readonly sides: readonly (readonly BattleUnitSetup[])[];
    }
  /**
   * The Fighting Pit (spec 0105): one table of fighters and items both sides draft from, and who picks
   * first (a seeded coin flip).
   */
  | {
      readonly game: 'pit';
      readonly fighters: readonly UnitId[];
      readonly items: readonly ItemId[];
      readonly first: PitSide;
    }
  /** Bones (spec 0110): the die faces in the order they come up, indexes into `bones.faces`. */
  | { readonly game: 'bones'; readonly rolls: readonly number[] }
  /** Memory of the fallen: 12 face down cards (6 unit pairs), and the unit all 6 pairs win. */
  | { readonly game: 'memory'; readonly cards: readonly UnitId[]; readonly prize: UnitId | null }
  /** Catapult: the target's distance (0 to 1 of the range) and each shot's wind. */
  | { readonly game: 'catapult'; readonly target: number; readonly wind: readonly number[] }
  | PlaceGameSetup;

/** What each spec 0111 game rolled on arrival. Cells on a square grid count row by row from 0. */
export type PlaceGameSetup =
  /** Knucklebones: each round's dice, yours and the keeper's, and what each of your dice turns up if rerolled. */
  | {
      readonly game: 'dice';
      readonly rounds: readonly {
        readonly you: readonly number[];
        readonly keeper: readonly number[];
        readonly reroll: readonly number[];
      }[];
    }
  /** Axe throw: the rival axes already stuck (degrees round the log) and each throw's turn time in ms. */
  | { readonly game: 'axes'; readonly stuck: readonly number[]; readonly periods: readonly number[] }
  /** Odd soldier: each round's odd soldier (0 to 11), what differs on it, and the round's base look. */
  | {
      readonly game: 'soldiers';
      readonly rounds: readonly { readonly odd: number; readonly detail: string; readonly look: number }[];
    }
  /** Pig race: the pigs and their odds, each pig's pace for every second of the race, and the winner. */
  | {
      readonly game: 'pigs';
      readonly pigs: readonly { readonly name: string; readonly odds: number }[];
      readonly paces: readonly (readonly number[])[];
      readonly winner: number;
    }
  /** Sealed auction: the lots (an item or a unit each) and each rival's sealed bids, one per lot. */
  | {
      readonly game: 'auction';
      readonly lots: readonly { readonly kind: 'item' | 'unit'; readonly id: string }[];
      readonly rivals: readonly { readonly name: string; readonly bids: readonly number[] }[];
    }
  /** Treasure dig: the chest's cell, coin cells, and trap cells with the gold each costs. */
  | {
      readonly game: 'dig';
      readonly chest: number;
      readonly coins: readonly number[];
      readonly traps: readonly { readonly cell: number; readonly gold: number }[];
    }
  /** Tower stack: each stone's slide time across in ms. */
  | { readonly game: 'tower'; readonly periods: readonly number[] }
  /**
   * Beacon mirrors: the beacon's edge cell and heading (0 up, 1 right, 2 down, 3 left), the towers' cells,
   * stone walls, the mirrors (0 is /, 1 is \) and the turns allowed.
   */
  | {
      readonly game: 'mirrors';
      readonly size: number;
      readonly beacon: { readonly cell: number; readonly dir: number };
      readonly towers: readonly number[];
      readonly walls: readonly number[];
      readonly mirrors: readonly { readonly cell: number; readonly dir: number }[];
      readonly turns: number;
    }
  /** Star map: every star (0 to 1 of the sky), the sign's stars in drawing order, and how long it shows. */
  | {
      readonly game: 'stars';
      readonly stars: readonly { readonly x: number; readonly y: number }[];
      readonly path: readonly number[];
      readonly showMs: number;
    }
  /** Tilt maze: rows of the grid ('#' wall, '.' floor), the marble's start, the exit, coins and tilts allowed. */
  | {
      readonly game: 'maze';
      readonly rows: readonly string[];
      readonly start: number;
      readonly exit: number;
      readonly coins: readonly number[];
      readonly tilts: number;
    };

/** Where a minigame stands (spec 0059 step 5). */
export interface MinigameState {
  /** The intro panel, a panel game being played (spec 0059 step 6), or over. */
  readonly stage: 'intro' | 'playing' | 'done';
  /** The bet placed: on which side, how much (already taken from your gold). */
  readonly bet?: { readonly side: 0 | 1; readonly amount: number };
  /** The Fighting Pit's draft (spec 0105): table indexes each side took, and whose turn it is. */
  readonly draft?: PitDraft;
  /** A panel game's score as the UI reported it, clamped (spec 0059 step 6). */
  readonly score?: number;
  /** Bones (spec 0110): dice rolled so far, the gold in the pot and the bones showing. */
  readonly rolled?: number;
  readonly pot?: number;
  readonly bones?: number;
  /** Memory: the unit that joined, when all pairs were found. */
  readonly joined?: UnitId;
  /**
   * Spec 0111 games played in the core, one `minigameMove` at a time: the moves made so far (a dig's cells,
   * a duel's rerolls, the coins each side took, the bids), and what the game keeps between them.
   */
  readonly moves?: readonly number[];
  /** The pig race: the pig backed (an index) and the stake taken. */
  readonly pick?: number;
  readonly stake?: number;
  /** Gold won or lost so far in a game that pays as it goes (the dig, the auction's spend). */
  readonly net?: number;
  /** What the game gave besides gold: items and units (the auction's lots won). */
  readonly prizes?: readonly string[];
  /** How it ended, and what it paid (gold counts a won bet's stake back; below 0 when the visit cost gold). */
  readonly outcome?: 'won' | 'lost' | 'refund' | 'stopped';
  readonly paid?: { readonly gold: number; readonly item: ItemId | null };
}

/** A side in the Fighting Pit (spec 0105). */
export type PitSide = 'you' | 'them';
/** What one side drafted: indexes into the pit's `fighters` and `items`. */
export interface PitPicks {
  readonly fighters: readonly number[];
  readonly items: readonly number[];
}
export interface PitDraft {
  readonly you: PitPicks;
  readonly them: PitPicks;
  readonly turn: PitSide;
}

export interface MinigamePhase {
  readonly kind: 'minigame';
  readonly node: NodeId;
  readonly game: MinigameKind;
  readonly setup: MinigameSetup;
  readonly state: MinigameState;
}

/** What a place rolled on arrival (spec 0059), kept so a reload shows the same offer. */
export type PlaceRoll =
  /** Quests on offer; empty when a unit is still away. */
  | { readonly kind: 'quests'; readonly quests: readonly string[] }
  /** The caged unit and its guards' faction. */
  | { readonly kind: 'prisoner'; readonly unit: UnitId; readonly guards: TraitId }
  /** A band: its members, the champion (an index into them) and the unit it offers to join or trade. */
  | {
      readonly kind: 'band';
      readonly band: string;
      readonly members: readonly BattleUnitSetup[];
      readonly champion: number;
      readonly offer: UnitId;
      /** The duel's size, as many of yours as of theirs (spec 0087); absent on older saves: 2 against 2. */
      readonly duel?: number;
    }
  /** A bounty board (spec 0059 step 4): the elite it names, the place its seal marks. */
  | { readonly kind: 'contract'; readonly target: NodeId | null }
  /** A hoard (spec 0060): the gold, the items to pick from, or the unit it holds. */
  | {
      readonly kind: 'hoard';
      /** A fight on the detour was lost (spec 0107): the hoard is gone. */
      readonly lost?: true;
      readonly gold?: number;
      readonly items?: readonly ItemId[];
      readonly unit?: UnitId;
    }
  /**
   * The Cold Forge (spec 0109): a component you own and a combined item it makes, a combined item you
   * own and its parts. Null when you own none.
   */
  | {
      readonly kind: 'forge';
      readonly finish: { readonly from: ItemId; readonly into: ItemId } | null;
      readonly melt: { readonly from: ItemId; readonly into: readonly ItemId[] } | null;
    }
  /** Sealed crates (spec 0109): which of the event's crates each card holds, and the one peeked at. */
  | { readonly kind: 'crates'; readonly order: readonly number[]; readonly peeked?: number }
  /** The gods watching (spec 0173), and what being chosen costs now. */
  | { readonly kind: 'gods'; readonly gods: readonly TraitId[]; readonly price: number };

/** One fight of a siege (spec 0104), rolled on arrival with its enemies already on their cells. */
export interface SiegeFight {
  readonly stage: SiegeStage;
  readonly enemy: readonly BattleUnitSetup[];
}

/**
 * A siege (spec 0104): three fights in a row, the wall, the courtyard and the keep, on one placement.
 * `fight` counts the fights won; the board heals fully before each. All or nothing: a lost fight ends it.
 */
export interface SiegeState {
  readonly node: NodeId;
  readonly fight: 0 | 1 | 2 | 3;
  readonly fights: readonly SiegeFight[];
  /** A fight was lost: the siege is over. */
  readonly lost?: true;
}

/** A card on a siege's prize (spec 0104) or an act boss's (spec 0153): an item or a unit for your team. */
export type PrizeCard =
  { readonly kind: 'item'; readonly id: ItemId } | { readonly kind: 'unit'; readonly id: UnitId };

/** A unit away on a quest (spec 0059 step 3): off the board and bench until it returns. */
export interface AwayUnit {
  readonly unit: OwnedUnit;
  readonly quest: string;
  /** The camp place it returns at; null when the quest had none. */
  readonly camp: NodeId | null;
  /** The quest place it left from. */
  readonly from: NodeId;
  /** Ready to come back: with its reward (the camp was visited) or without (the camp was passed). */
  readonly due: 'reward' | 'plain' | null;
}

/** A unit offered in the recruit row before a battle (spec 0037), priced in gold. */
export interface RecruitOffer {
  readonly id: UnitId;
  readonly cost: number;
  readonly sold: boolean;
}

/** The recruit row: rolled when you enter a battle node, unless it was locked at the last one. */
export interface RecruitRow {
  readonly offers: readonly RecruitOffer[];
  /** Kept for the next battle node (then it unlocks itself). */
  readonly locked: boolean;
}

/** What a battle pays, worked out when it starts and credited when it is finished (spec 0037). */
export interface BattleReward {
  readonly gold: number;
  readonly item: ItemId | null;
  /** A bounty's pay on top, when this fight was its target (spec 0059 step 4). */
  readonly bounty?: { readonly gold: number; readonly item: ItemId | null };
  /** Gold for beating the traveler who joined the enemy (spec 0095), included in `gold`. */
  readonly traveler?: number;
  /** Gold for losing again right after a loss (spec 0098), included in `gold`. */
  readonly lossStreak?: number;
  /** Of `gold`, the Moneylender's interest (spec 0163). */
  readonly interest?: number;
  /** An elite's spoils (spec 0161): take one of these after the fight. */
  readonly spoils?: readonly ItemId[];
  /** An item an event promised (spec 0109), when the fight already pays one in `item`. */
  readonly promised?: ItemId;
}

/** A lost fight's health cost and how it adds up, for the result screen (spec 0059 step 1). */
export interface HealthLoss {
  /** The floor's base cost (with the act's addition). */
  readonly base: number;
  /** Stars still standing on the enemy side. */
  readonly stars: number;
  readonly perStar: number;
  /** 1, or the elite multiplier. */
  readonly mult: number;
  /** What it costs: (base + perStar x stars) x mult rounded up, or all of it on a boss that ends the run. */
  readonly total: number;
}

export type Offer =
  | { readonly kind: 'unit'; readonly id: UnitId; readonly price: number; readonly sold: boolean }
  | { readonly kind: 'item'; readonly id: ItemId; readonly price: number; readonly sold: boolean };

/**
 * Why a fight is fought, when a place started it (spec 0059): it decides the fight's reward, its loss
 * cost and where the run goes after it. Absent: a plain map battle.
 */
export type BattleContext =
  | 'prisoner'
  | 'encounter'
  | 'duel'
  | 'bounty'
  | 'siege'
  | 'wager'
  | 'pit'
  /** An event's fights (spec 0109): a duel with its foe, or a fight against the act's units. */
  | 'eventDuel'
  | 'eventFight';

/** Minigame fights (spec 0059 step 5): they never cost health. */
export const MINIGAME_CONTEXTS: ReadonlySet<BattleContext> = new Set(['wager', 'pit']);

/** An event, or a place built on one (spec 0059): `rolled` holds what the place rolled on arrival. */
export interface EventPhase {
  readonly kind: 'event';
  readonly node: NodeId;
  readonly event: EventId;
  readonly chosen: number | null;
  /** Lines you had at 3★ on arrival, by their 1 star unit: no choice gives them. */
  readonly finished?: readonly UnitId[];
  readonly rolled?: PlaceRoll;
  /** The chosen choice's fight and how it went (spec 0059). */
  readonly fought?: 'won' | 'lost';
  /** What that fight paid and cost, shown on the result (spec 0090): gold, an item, health lost. */
  readonly spoils?: { readonly gold: number; readonly item: ItemId | null; readonly health: number };
  /** What a choice made without a fight came to (spec 0109), shown on the result. */
  readonly came?: EventResult;
}

/** What an event choice changed (spec 0109): a detour's rows, plus blessings and omens it left. */
export interface EventResult extends DetourResult {
  /** Blessings for one unit or one trait: who (a unit id or a trait id), the stats, the fights. */
  readonly blessed?: readonly { readonly who: string; readonly stats: StatMods; readonly fights: number }[];
  readonly omens?: readonly Omen[];
}

/** What a detour changed (spec 0096), worked out from the run before and after. */
export interface DetourResult {
  readonly gold: number;
  readonly health: number;
  readonly items: readonly ItemId[];
  readonly lostItems: readonly ItemId[];
  readonly units: readonly UnitId[];
  readonly lostUnits: readonly UnitId[];
  /** What a recruit's merge evolved into, when the new unit completed a set. */
  readonly evolved?: readonly UnitId[];
  /** A board blessing, given to the units on the board. */
  readonly stats?: StatMods;
}

/** Where a fight a place started goes back to (spec 0059): its event, the choice, the unit it picked. */
export interface PlaceReturn {
  readonly event: EventPhase;
  readonly choice: number;
  readonly uid?: UnitUid;
  /** Every unit a choice made with several sends (a band's team duel, spec 0087); `uid` is the first. */
  readonly uids?: readonly UnitUid[];
}

/** What the run is waiting on. The UI renders one screen per phase kind. */
export type Phase =
  | { readonly kind: 'map' }
  /** An act's boss is beaten and another act follows; `leaveNode` marches on (spec 0014). */
  | { readonly kind: 'actCleared'; readonly act: number }
  | {
      readonly kind: 'prepare';
      readonly node: NodeId;
      readonly enemy: readonly BattleUnitSetup[];
      readonly attempt: number;
      /** The layout this node's battlefield uses and its grid (spec 0036); absent means open ground. */
      readonly layout?: string;
      readonly terrain?: TerrainGrid;
      readonly context?: BattleContext;
      /** A fight a place offered as a choice: losing it never takes you below 1 health (spec 0059). */
      readonly chosen?: boolean;
      readonly back?: PlaceReturn;
      /** A siege's first fight, the wall (spec 0104). */
      readonly siege?: SiegeState;
      /** The minigame this fight belongs to (spec 0059 step 5). */
      readonly minigame?: MinigamePhase;
      /** A traveler or the weather (spec 0095). */
      readonly fightEvent?: FightEvent;
    }
  /** Battle resolved. The UI re-simulates `input` to get events for playback (deterministic). */
  | {
      readonly kind: 'battle';
      readonly node: NodeId;
      readonly input: BattleInput;
      readonly won: boolean;
      readonly attempt: number;
      readonly layout?: string;
      /** Shown when the fight ends, credited by finishBattle. */
      readonly reward: BattleReward;
      /** Health a loss costs (null on a win), taken by finishBattle (spec 0059 step 1). */
      readonly loss: HealthLoss | null;
      readonly context?: BattleContext;
      readonly chosen?: boolean;
      readonly back?: PlaceReturn;
      /** Your units that fought it (their wounds close after it). */
      readonly fielded?: readonly UnitUid[];
      /** A siege fight: the siege as it stands after this fight (spec 0104). */
      readonly siege?: SiegeState;
      /** A minigame fight: the minigame as it stands after it (spec 0059 step 5). */
      readonly minigame?: MinigamePhase;
      /** The fight's event (spec 0095), for the battle's chip. */
      readonly fightEvent?: FightEvent;
    }
  | MinigamePhase
  /** Between a siege's fights (spec 0104): on to the next. */
  | ({ readonly kind: 'siege' } & SiegeState)
  /** All three siege fights won (spec 0104): the gold is paid; pick one card. */
  | {
      readonly kind: 'siegePrize';
      readonly node: NodeId;
      readonly gold: number;
      readonly cards: readonly PrizeCard[];
    }
  /** An act's boss beaten (spec 0153): the gold is paid; pick one card, then the act cleared screen. */
  | {
      readonly kind: 'bossPrize';
      readonly node: NodeId;
      readonly gold: number;
      readonly cards: readonly PrizeCard[];
    }
  /** A Fighting Pit (spec 0105) before you choose: join the draft, or wager on two AI teams. */
  | { readonly kind: 'pit'; readonly node: NodeId }
  | EventPhase
  | { readonly kind: 'rest'; readonly node: NodeId }
  /** An inn (spec 0099): meals, two hires, the peddler's items and one board slot. No reroll. */
  | {
      readonly kind: 'inn';
      readonly node: NodeId;
      readonly offers: readonly Offer[];
      readonly slot: { readonly price: number; readonly sold: boolean };
    }
  /** A smithy (spec 0172): the item of yours he asks for (null: none he can better), and what he gives for it. */
  | {
      readonly kind: 'smithy';
      readonly node: NodeId;
      readonly ask: { readonly id: ItemId; readonly at: ItemRef } | null;
      readonly offers: readonly ItemId[];
    }
  /** An elite's spoils (spec 0161): take one of these items. */
  | { readonly kind: 'spoils'; readonly node: NodeId; readonly items: readonly ItemId[] }
  /** A detour's event (spec 0096): already applied, shown until you go on. */
  | {
      readonly kind: 'detour';
      readonly node: NodeId;
      readonly detour: string;
      readonly result: DetourResult;
    }
  /** Spec 0106: a chest of one rarity (item tier 1 to 4): pick one of its items, or its gold pile. */
  | {
      readonly kind: 'treasure';
      readonly node: NodeId;
      readonly rarity: number;
      readonly items: readonly ItemId[];
      readonly gold: number;
    }
  | { readonly kind: 'ended'; readonly outcome: 'victory' | 'defeat' };

export type PhaseKind = Phase['kind'];

export interface RunStats {
  readonly battlesWon: number;
  readonly battlesLost: number;
  /** Index = floor (1-based; index 0 unused). */
  readonly healthLostByFloor: readonly number[];
  readonly unitsPicked: readonly UnitId[];
  readonly unitsEvolved: readonly UnitId[];
  readonly itemsBuilt: readonly ItemId[];
}

/**
 * mergeCount identical units are ready to evolve and the player must pick what they become.
 * While this is set, the only allowed action is chooseEvolution.
 */
export interface PendingEvolution {
  readonly from: UnitId;
  readonly uids: readonly UnitUid[];
  readonly options: readonly UnitId[];
}

/** Plain JSON. Anything derivable (traits, team size, battle events) is not stored. */
/** A board buff for a few fights (spec 0108): a shrine, a drill, the rest site's Drill. */
export interface Blessing {
  readonly stats: StatMods;
  /** Fights left, counting the next one. */
  readonly fights: number;
  /** Only this unit (spec 0109). */
  readonly uid?: UnitUid;
  /** Only units of this faction or class (spec 0109). */
  readonly trait?: TraitId;
}

/** An omen an event left (spec 0109), and the fight it is being spent on (`at`). */
export type HeldOmen = Omen & { readonly at?: NodeId };

export interface RunState {
  readonly version: number;
  readonly seed: number;
  readonly act: number; // index into ContentDb.acts
  /** The run's trial (spec 0162). Absent: the normal game. */
  readonly trial?: number;
  /** Who leads the run (spec 0163). Absent when nobody does, as on saves from before warlords. */
  readonly warlord?: string;
  /** The day this run is the daily of (spec 0164). Absent on every other run. */
  readonly daily?: string;
  readonly rng: Readonly<Record<RngStream, number>>;
  readonly map: MapGraph;
  readonly path: readonly NodeId[]; // visited nodes, last = current
  readonly health: number;
  readonly gold: number;
  readonly nextUid: UnitUid;
  /** Ordered by uid, which is acquisition order. */
  readonly units: readonly OwnedUnit[];
  readonly inventory: readonly ItemId[];
  readonly seenEvents: readonly EventId[];
  /** Quests offered so far: a quest is offered once a run (spec 0059 step 3). */
  readonly seenQuests: readonly string[];
  /** A unit away on a quest, or null. One at a time. */
  readonly away: AwayUnit | null;
  /** An open bounty: the elite you promised to beat (spec 0059 step 4). One at a time. */
  readonly bounty: { readonly target: NodeId } | null;
  /** Minigames played this run (spec 0059 step 5): a place rolls an unplayed one while any remain. */
  readonly seenMinigames: readonly MinigameKind[];
  /** The factions and lines this run plays with (spec 0032); every unit gain draws from it. */
  readonly pool: RunPool;
  /** The gods this run can meet (spec 0173), drawn from its seed (`loadSave` fills an older save's). */
  readonly gods?: readonly TraitId[];
  /** Units chosen so far: what the next one costs. */
  readonly godsPaid?: number;
  /** The last act their event came in. */
  readonly godsMet?: number;
  /** Pip's faces the player picked for the fights at this place. */
  readonly dice?: { readonly node: NodeId; readonly faces: readonly number[] };
  /** Board slots bought with gold, on top of the natural team size. */
  readonly boughtSlots: number;
  /** Board slots bought at inns, one an inn (spec 0099). */
  readonly innSlots: number;
  readonly evolution: PendingEvolution | null;
  /** The recruit row of the current or last battle node (spec 0037). */
  readonly recruitRow: RecruitRow | null;
  /**
   * Inside an excursion site (spec 0071): its gate, the act place you came from (still the last `path`
   * entry), the site places walked and the scouts sent. Null on the act map.
   */
  readonly site: SiteState | null;
  /** Gates entered this act (spec 0071); never offered again. */
  readonly takenGates: readonly NodeId[];
  /** The last fight event met (spec 0095): the next one is never the same kind. */
  readonly lastFightEvent?: FightEventKind;
  /** Losses in a row on the march's own fights (spec 0098); a win clears it. Absent means none. */
  readonly lossStreak?: number;
  /** Items 3★ units brought this act (spec 0161), at most `economy.trophy.perAct`. Absent means none. */
  readonly trophies?: readonly ItemId[];
  /** Won battles on the march since the last one that left an item (`battleItemEvery`). Absent means none. */
  readonly dryWins?: number;
  /**
   * Board blessings (spec 0108): stats every unit on the board fights with, each for `fights` more
   * fights. Absent means none.
   */
  readonly blessings?: readonly Blessing[];
  /** Where the player put the dwarves' cannon (spec 0112). Absent: the middle of the back row. */
  readonly cannon?: Cell;
  /** What events left waiting on the road ahead (spec 0109). Absent means none. */
  readonly omens?: readonly HeldOmen[];
  readonly phase: Phase;
  readonly stats: RunStats;
}

export interface SiteState {
  readonly gate: NodeId;
  readonly from: NodeId;
  readonly path: readonly NodeId[];
  readonly scouts: number;
}

/** An item you own: on the item bench, or carried by a unit (spec 0101). */
export type ItemRef =
  | { readonly kind: 'bench'; readonly index: number }
  | { readonly kind: 'unit'; readonly uid: UnitUid; readonly index: number };

/** Every player decision. applyAction(state, action, ctx) => new state | error. */
export type PlayerAction =
  | { readonly type: 'chooseNode'; readonly node: NodeId }
  /** Inside an excursion site (spec 0071): send a scout one depth further, or go back to the act map. */
  | { readonly type: 'scoutSite' }
  | { readonly type: 'leaveSite' }
  | { readonly type: 'moveUnit'; readonly uid: UnitUid; readonly to: Slot } // swaps if occupied
  /** Put the dwarves' cannon on a cell of your half (spec 0112); swaps with a unit there. */
  | { readonly type: 'moveCannon'; readonly to: Cell }
  | { readonly type: 'sellUnit'; readonly uid: UnitUid }
  /** Equip from inventory. `fuseWith` = index of a held item to combine with (after UI confirmation). */
  | {
      readonly type: 'equipItem';
      readonly inventoryIndex: number;
      readonly uid: UnitUid;
      readonly fuseWith: number | null;
    }
  | { readonly type: 'unequipItem'; readonly uid: UnitUid; readonly itemIndex: number }
  | { readonly type: 'fuseInventory'; readonly a: number; readonly b: number }
  /** Combine any two items you own, loose or carried (spec 0101). */
  | { readonly type: 'craftItem'; readonly parts: readonly ItemRef[] }
  | { readonly type: 'chooseEvolution'; readonly index: number }
  | { readonly type: 'buySlot' }
  /** A traveler before a fight (spec 0095): hire him for his price, or send him off to the enemy. */
  | { readonly type: 'travelerChoose'; readonly hire: boolean }
  /** `seed` makes the battle's dice; the UI passes a fresh one (spec 0034), without it the run seed decides. */
  | { readonly type: 'startBattle'; readonly seed?: number }
  | { readonly type: 'finishBattle' } // battle playback done -> map / retry / act cleared / ended
  | { readonly type: 'recruitBuy'; readonly index: number }
  | { readonly type: 'recruitReroll' }
  | { readonly type: 'recruitLock' }
  /** Take one of a chest's items, or of an elite's spoils (spec 0161). */
  | { readonly type: 'pickItem'; readonly index: number }
  /** Spec 0106: take the treasure chest's gold pile instead of an item. */
  | { readonly type: 'takeTreasureGold' }
  /** The Fighting Pit (spec 0105): join the draft or wager; the bet (0 watches); a pick; the fight. */
  | { readonly type: 'pitMode'; readonly mode: 'join' | 'wager' }
  | { readonly type: 'pitBet'; readonly bet: number }
  | { readonly type: 'pitPick'; readonly kind: 'fighter' | 'item'; readonly index: number }
  | {
      readonly type: 'pitFight';
      /** One cell on your half per drafted fighter, in draft order. */
      readonly cells: readonly Cell[];
      /** Per drafted fighter, indexes into your drafted items (at most `run.itemSlots` each). */
      readonly items: readonly (readonly number[])[];
    }
  | { readonly type: 'restChoose'; readonly choice: 'heal' | 'boost' }
  /** Spec 0099: buy this many hot meals, one inn offer, or the inn's board slot. */
  | { readonly type: 'innEat'; readonly meals: number }
  | { readonly type: 'innBuy'; readonly index: number }
  | { readonly type: 'innSlot' }
  /** Spec 0173: which of Pip's faces count, with enough chosen units to pick them. */
  | { readonly type: 'pickDice'; readonly faces: readonly number[] }
  /** Spec 0172: give the item the smith asks for, for one of his. */
  | { readonly type: 'smithyTrade'; readonly index: number }
  /**
   * `uid`: the unit a place choice is made with (spec 0059); `uids` when it is made with several (a band's
   * team duel, spec 0087).
   */
  | {
      readonly type: 'eventChoose';
      readonly index: number;
      readonly uid?: UnitUid;
      readonly uids?: readonly UnitUid[];
    }
  /** Between a siege's fights (spec 0104): fight the next one. */
  | { readonly type: 'siegeNext' }
  /** The siege's prize (spec 0104): take one of its cards. */
  | { readonly type: 'siegePrize'; readonly index: number }
  /** Take one card of the act boss's prize (spec 0153). */
  | { readonly type: 'bossPrize'; readonly index: number }
  /**
   * A minigame (spec 0059 step 5): `play` from the intro (a wager names `side` and `bet`), `leave` from the
   * intro or when it is over.
   */
  | {
      readonly type: 'minigameChoose';
      readonly choice: 'play' | 'leave';
      readonly side?: 0 | 1;
      readonly bet?: number;
    }
  /** A skill panel game's result (spec 0059 step 6); the core clamps it and pays by the game's table. */
  | { readonly type: 'minigameFinish'; readonly score: number }
  /** Bones' next move (spec 0110): `roll` or `stop`. */
  | { readonly type: 'minigameStep'; readonly choice: 'roll' | 'stop' }
  /**
   * A spec 0111 game's move, played in the core: a cell dug, a die rerolled, coins taken, a bid, a pig
   * backed (`move` the pig, `amount` the stake). Each game's file says what its numbers mean.
   */
  | { readonly type: 'minigameMove'; readonly move: number; readonly amount?: number }
  | { readonly type: 'leaveNode' };

export type ActionResult =
  { readonly ok: true; readonly state: RunState } | { readonly ok: false; readonly error: string };

/** What Platform persists. The core never reads the clock; the UI stamps savedAt. */
export interface SaveFile {
  readonly version: number;
  readonly savedAt: number;
  readonly run: RunState;
}
