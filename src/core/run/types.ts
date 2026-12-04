import type { TerrainGrid } from '../terrain';
import type { BattleInput, BattleUnitSetup } from '../battle/types';
import type { EventId, ItemId, NodeId, TraitId, UnitId, UnitUid } from '../ids';
import type { MapGraph } from '../map/types';
import type { RngStream } from '../rng';
import type { StatMods } from '../stats';

export const RUN_STATE_VERSION = 10;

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
    };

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

export type ShopOffer =
  | { readonly kind: 'unit'; readonly id: UnitId; readonly price: number; readonly sold: boolean }
  | { readonly kind: 'item'; readonly id: ItemId; readonly price: number; readonly sold: boolean };

/**
 * Why a fight is fought, when a place started it (spec 0059): it decides the fight's reward, its loss
 * cost and where the run goes after it. Absent: a plain map battle.
 */
export type BattleContext =
  | 'muster'
  | 'prisoner'
  | 'encounter'
  | 'duel'
  | 'bounty'
  | 'siege'
  | 'wager'
  | 'puzzle'
  | 'gauntlet'
  | 'brawl';

/** An event, or a place built on one (spec 0059): `rolled` holds what the place rolled on arrival. */
export interface EventPhase {
  readonly kind: 'event';
  readonly node: NodeId;
  readonly event: EventId;
  readonly chosen: number | null;
  readonly rolled?: PlaceRoll;
  /** The chosen choice's fight and how it went (spec 0059). */
  readonly fought?: 'won' | 'lost';
}

/** Where a fight a place started goes back to (spec 0059): its event, the choice, the unit it picked. */
export interface PlaceReturn {
  readonly event: EventPhase;
  readonly choice: number;
  readonly uid?: UnitUid;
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
    }
  | {
      readonly kind: 'shop';
      readonly node: NodeId;
      readonly offers: readonly ShopOffer[];
      readonly rerolls: number;
    }
  | EventPhase
  | { readonly kind: 'rest'; readonly node: NodeId }
  | { readonly kind: 'treasure'; readonly node: NodeId; readonly items: readonly ItemId[] }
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
export interface RunState {
  readonly version: number;
  readonly seed: number;
  readonly act: number; // index into ContentDb.acts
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
  /** Board slots bought with gold, on top of the natural team size. */
  readonly boughtSlots: number;
  /** Board slots from muster battles, one each, win or lose (spec 0059). */
  readonly musterSlots: number;
  readonly evolution: PendingEvolution | null;
  /** The recruit row of the current or last battle node (spec 0037). */
  readonly recruitRow: RecruitRow | null;
  readonly phase: Phase;
  readonly stats: RunStats;
}

/** Every player decision. applyAction(state, action, ctx) => new state | error. */
export type PlayerAction =
  | { readonly type: 'chooseNode'; readonly node: NodeId }
  | { readonly type: 'moveUnit'; readonly uid: UnitUid; readonly to: Slot } // swaps if occupied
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
  | { readonly type: 'chooseEvolution'; readonly index: number }
  | { readonly type: 'buySlot' }
  /** `seed` makes the battle's dice; the UI passes a fresh one (spec 0034), without it the run seed decides. */
  | { readonly type: 'startBattle'; readonly seed?: number }
  | { readonly type: 'finishBattle' } // battle playback done -> map / retry / act cleared / ended
  | { readonly type: 'recruitBuy'; readonly index: number }
  | { readonly type: 'recruitReroll' }
  | { readonly type: 'recruitLock' }
  | { readonly type: 'pickItem'; readonly index: number }
  | { readonly type: 'shopBuy'; readonly index: number }
  | { readonly type: 'shopReroll' }
  | { readonly type: 'restChoose'; readonly choice: 'heal' | 'boost' }
  /** `uid`: the unit a place choice is made with (spec 0059). */
  | { readonly type: 'eventChoose'; readonly index: number; readonly uid?: UnitUid }
  | { readonly type: 'leaveNode' };

export type ActionResult =
  { readonly ok: true; readonly state: RunState } | { readonly ok: false; readonly error: string };

/** What Platform persists. The core never reads the clock; the UI stamps savedAt. */
export interface SaveFile {
  readonly version: number;
  readonly savedAt: number;
  readonly run: RunState;
}
