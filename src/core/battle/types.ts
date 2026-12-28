import type { TerrainGrid } from '../terrain';
import type { DamageType } from '../effects/types';

/** Built-in statuses use the reserved ids 'stun' and 'taunt'; content statuses use their own ids. */
import type { AbilityId, BattleUid, Cell, ItemId, StatusId, TraitId, UnitId } from '../ids';
import type { StatMods, Stats } from '../stats';

export type Team = 'player' | 'enemy';

export interface BattleUnitSetup {
  readonly def: UnitId;
  readonly items: readonly ItemId[];
  readonly cell: Cell; // absolute battlefield coordinates
  /** Permanent run bonuses (rest sites, events) and enemy floor scaling. */
  readonly bonus?: StatMods;
  /** Health it starts with, in % of its most (spec 0059 step 4: a siege's carried health); absent: 100. */
  readonly hpPct?: number;
  /** A hired or hostile traveler (spec 0095): drawn in his own colour, never on a board slot. */
  readonly traveler?: true;
  /** The lord of a besieged castle (spec 0104): wears a crown; his stat bonus is in `bonus`. */
  readonly lord?: true;
  /** A boss's three skill ids, in the order they join (spec 0153); absent: the first three of its five. */
  readonly skills?: readonly string[];
  /** The god that chose it (spec 0173), left out for a fight Aurex was not paid for. */
  readonly god?: TraitId;
  /** A shade of a chosen unit (Umbriel): drawn dark. */
  readonly shade?: true;
}

/** The three fights of a siege (spec 0104). */
export type SiegeStage = 'wall' | 'courtyard' | 'keep';

/** Where an off-board shooter stands (spec 0104): two castle towers and your catapult. */
export type BatterySpot = 'leftTower' | 'rightTower' | 'catapult';

/**
 * An off-board shooter (spec 0104): not a unit, never targeted, it fires `unit`'s basic attack at 1 star
 * (plus `bonus`) on that unit's attack rate, dealing `damagePct` of the damage, at a random opposing unit.
 */
export interface Battery {
  readonly team: Team;
  readonly unit: UnitId;
  readonly bonus?: StatMods;
  readonly damagePct: number;
  readonly spot: BatterySpot;
}

/** A siege fight's rules (spec 0104). The wall: ladder columns and batteries. */
export interface SiegeRules {
  readonly stage: SiegeStage;
  /** The columns where a ladder climbs the wall, from row HALF up to row HALF - 1. */
  readonly ladders?: readonly number[];
  readonly batteries?: readonly Battery[];
}

/** Weather over a fight (spec 0095). */
export type Weather = 'storm' | 'wind' | 'rain';

export interface BattleInput {
  readonly seed: number;
  readonly player: readonly BattleUnitSetup[];
  readonly enemy: readonly BattleUnitSetup[];
  /** The battlefield (spec 0036), resolved; absent means open ground. */
  readonly terrain?: TerrainGrid;
  /** The fight's weather (spec 0095); absent means a clear day. */
  readonly weather?: Weather;
  /**
   * An old siege wave (spec 0097), kept so replays saved before spec 0104 play the same: the enemy half is
   * the wall walk, and a step up onto it takes `places.siege.climbMoveCost` times as long. New sieges set
   * `siege` instead.
   */
  readonly siegeWave?: 1 | 2 | 3;
  /** A siege fight (spec 0104): its stage and, on the wall, its ladders and batteries. */
  readonly siege?: SiegeRules;
  /** Where the player wants the dwarves' cannon (spec 0112); the nearest free cell if it is taken. */
  readonly cannon?: Cell;
  /** The trial it is fought at (spec 0162), so a replay plays the same; absent: the context's own rules. */
  readonly trial?: number;
  /** Who leads the player's side (spec 0163); absent when nobody does, or when it isn't your warband fighting. */
  readonly warlord?: string;
  /** Pip's faces for the player's chosen (spec 0173); absent, the fight rolls its own from its seed. */
  readonly dice?: readonly number[];
}

/** Every event carries the tick it happened on. The renderer interpolates between ticks. */
export type BattleEvent =
  | {
      readonly type: 'unitSpawned';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly team: Team;
      readonly def: UnitId;
      readonly stars: number;
      readonly cell: Cell;
      readonly maxHp: number;
      /** Health it starts with when below its most (spec 0059 step 4: a siege's carried health). */
      readonly hp?: number;
      readonly maxMana: number;
      readonly mana: number;
      /** A traveler (spec 0095). */
      readonly traveler?: true;
      /** The lord of a besieged castle (spec 0104): wears a crown. */
      readonly lord?: true;
      /** Umbriel's copy of a chosen unit (spec 0173). */
      readonly shade?: true;
    }
  /** A god acted (spec 0173) through `uid`; `target` is who it struck, moved or answered with. */
  | {
      readonly type: 'god';
      readonly tick: number;
      readonly god: TraitId;
      readonly uid: BattleUid;
      readonly target?: BattleUid;
    }
  | {
      readonly type: 'traitsActive';
      readonly tick: number;
      readonly team: Team;
      readonly traits: readonly { readonly trait: TraitId; readonly count: number; readonly level: number }[];
    }
  | {
      readonly type: 'unitMoved';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly from: Cell;
      readonly to: Cell;
      readonly arriveTick: number;
      /** Pushed by an enemy (knockback), not moving on its own. */
      readonly forced?: boolean;
      /** A leap or a landing after a catch (spec 0044): no walk, an arc. */
      readonly leap?: boolean;
    }
  /** `catcher` caught `uid` at 1 health: it is lifted out of reach for a moment (spec 0044). */
  | { readonly type: 'caught'; readonly tick: number; readonly uid: BattleUid; readonly catcher: BattleUid }
  /** A fallen unit rose as a skeleton (spec 0050): `from` is the dead, or the Gravedigger for a minion. */
  | { readonly type: 'risen'; readonly tick: number; readonly uid: BattleUid; readonly from: BattleUid }
  /** It went down instead of dying (spec 0052): a bone pile or phylactery until `untilTick`, `hits` to break. */
  | {
      readonly type: 'collapsed';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly untilTick: number;
      readonly hits: number;
      readonly look: 'pile' | 'phylactery';
    }
  /** A plague corpse burst (spec 0052), spreading its poison to the units around it. */
  | { readonly type: 'plagueBurst'; readonly tick: number; readonly uid: BattleUid }
  /** A Gravedigger's old minion burst to make room for a new one (spec 0133). */
  | {
      readonly type: 'boneBurst';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly radius: number;
    }
  /** A chilled enemy under the Fimbul King's threshold shattered and dies (spec 0049). */
  | { readonly type: 'shattered'; readonly tick: number; readonly uid: BattleUid; readonly by: BattleUid }
  | {
      readonly type: 'attack';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly target: BattleUid;
      readonly ranged: boolean;
      readonly hitTick: number;
      /** A shaped attack (spec 0045): the bolt's line or the stone's cells, fixed when it was fired. */
      readonly shape?: 'line' | 'splash';
      readonly cells?: readonly Cell[];
    }
  | {
      readonly type: 'abilityCast';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly ability: AbilityId;
      readonly targets: readonly BattleUid[];
      readonly echo: boolean;
    }
  /** A boss used one of its skills (spec 0153); `joined` on the first use of it this fight. */
  | {
      readonly type: 'bossSkill';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly skill: string;
      readonly joined: boolean;
      readonly targets: readonly BattleUid[];
    }
  | {
      readonly type: 'damage';
      readonly tick: number;
      readonly source: BattleUid | null; // null = overtime or weather
      readonly target: BattleUid;
      readonly amount: number; // to HP
      readonly absorbed: number; // by shield
      /** The whole hit was blocked (block effect): nothing reached shield or health. */
      readonly blocked?: boolean;
      readonly damageType: DamageType;
      /**
       * `shared`: the part of a blow on an ally a Paladin took for it (spec 0046). `chained`: its share of a
       * blow on another unit of its soul chain (spec 0137).
       */
      readonly cause:
        | 'attack'
        | 'ability'
        | 'item'
        | 'trait'
        | 'dot'
        | 'reflect'
        | 'overtime'
        | 'shared'
        | 'chained'
        | 'weather'
        | 'battery';
      readonly hp: number; // after
      /** A critical hit (spec 0034). */
      readonly crit?: true;
      /** Held time (spec 0166): the blow as it was `kept`, and later what `landed` of it on the one who held it. */
      readonly held?: 'kept' | 'landed';
    }
  /**
   * A siege battery fired (spec 0104): an arrow at `target` from a tower, or the catapult's stone marked
   * on `cells` around `cell`. It lands at `impactTick`; the damage follows as `battery` damage events.
   */
  | {
      readonly type: 'batteryShot';
      readonly tick: number;
      readonly spot: BatterySpot;
      readonly target: BattleUid;
      readonly impactTick: number;
      readonly cell?: Cell;
      readonly cells?: readonly Cell[];
    }
  /** A storm's bolt struck `uid` (spec 0095); the damage follows as a `weather` damage event. */
  | { readonly type: 'lightning'; readonly tick: number; readonly uid: BattleUid }
  | { readonly type: 'dodge'; readonly tick: number; readonly uid: BattleUid; readonly attacker: BattleUid }
  /** Forest started or stopped hiding `uid` (spec 0036). */
  | { readonly type: 'hidden'; readonly tick: number; readonly uid: BattleUid; readonly hidden: boolean }
  /** `uid`'s basic attack at `target` missed (missChance). */
  | { readonly type: 'miss'; readonly tick: number; readonly uid: BattleUid; readonly target: BattleUid }
  /**
   * Turned in place to face its target: from `from` to `facing` (degrees: 0 faces +y, 90 faces +x),
   * done at `untilTick`. Moving units face along their path without a turn event.
   */
  | {
      readonly type: 'unitTurned';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly from: number;
      readonly facing: number;
      readonly untilTick: number;
    }
  | {
      readonly type: 'heal';
      readonly tick: number;
      readonly source: BattleUid;
      readonly target: BattleUid;
      readonly amount: number;
      readonly hp: number;
    }
  /** amount 0 = shields expired; `total` is always the new shield total. */
  | {
      readonly type: 'shield';
      readonly tick: number;
      readonly source: BattleUid;
      readonly target: BattleUid;
      readonly amount: number;
      readonly total: number;
    }
  | { readonly type: 'mana'; readonly tick: number; readonly uid: BattleUid; readonly mana: number }
  /** A strike marked on the ground (spec 0045): it lands on these cells at `landTick`. */
  | {
      readonly type: 'strikeMarked';
      readonly tick: number;
      readonly id: number;
      readonly uid: BattleUid;
      readonly cells: readonly Cell[];
      readonly landTick: number;
    }
  /** A marked strike landed (spec 0045). */
  | { readonly type: 'strikeLanded'; readonly tick: number; readonly id: number; readonly uid: BattleUid }
  /** A bomb blew up (spec 0112): on the unit that carried it. */
  | {
      readonly type: 'bombBurst';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly cell: Cell;
      readonly radius: number;
    }
  /** The ground split open on these cells (spec 0112): nobody steps onto them until it closes. */
  | {
      readonly type: 'chasmOpened';
      readonly tick: number;
      readonly id: number;
      readonly owner: BattleUid;
      readonly cells: readonly Cell[];
      readonly untilTick: number;
    }
  /** A wall of sand rose on these cells (spec 0114): enemy shots across it hit the sand. */
  | {
      readonly type: 'wallRaised';
      readonly tick: number;
      readonly id: number;
      readonly owner: BattleUid;
      readonly cells: readonly Cell[];
      readonly untilTick: number;
    }
  /** A wall of sand fell (spec 0114). */
  | { readonly type: 'wallFell'; readonly tick: number; readonly id: number }
  /** A chasm closed; `slam`: hard enough to hurt whoever is on or beside it. */
  | {
      readonly type: 'chasmClosed';
      readonly tick: number;
      readonly id: number;
      readonly cells: readonly Cell[];
      readonly slam: boolean;
    }
  /** Ground that hurts pulsed (spec 0166); it pulses again at `untilTick`, or this was its last when that is now. */
  | {
      readonly type: 'zonePulsed';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly cell: Cell;
      readonly radius: number;
      /** The two diagonals through the cell, instead of a square. */
      readonly shape?: 'diagonals';
      readonly untilTick: number;
    }
  /**
   * Beams turn once around a unit until `untilTick` (spec 0166, the Sundial Keeper), clockwise from `from`: quarter
   * turns from straight up the board, see `turnOf`.
   */
  | {
      readonly type: 'beamsTurned';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly from: number;
      readonly reach: number;
      readonly beams: number;
      readonly untilTick: number;
    }
  /** The beams stay on one enemy until `untilTick` (spec 0166, High Noon). */
  | {
      readonly type: 'beamsHeld';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly target: BattleUid;
      readonly untilTick: number;
      /** A beam off a mirror, a shard's way back or a link (the Mirror Order), not the sun's. */
      readonly glass?: true;
    }
  /** A rune carved on a cell (spec 0040). */
  | {
      readonly type: 'runePlaced';
      readonly tick: number;
      readonly id: number;
      readonly owner: BattleUid;
      readonly cell: Cell;
      readonly untilTick: number;
    }
  /** A rune gone: stepped on, burst (its time ran out or a chain set it off), or faded with its carver. */
  | {
      readonly type: 'runeEnded';
      readonly tick: number;
      readonly id: number;
      readonly cell: Cell;
      readonly how: 'stepped' | 'burst' | 'faded';
    }
  | {
      readonly type: 'statusApplied';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly status: StatusId;
      readonly untilTick: number | null;
      readonly source: BattleUid;
      /** An ailment's stack count after this application (spec 0055). */
      readonly stacks?: number;
      /** The most stacks it can reach (spec 0116 wall pips, spec 0117 rage marks). */
      readonly cap?: number;
      /** What one copy of it changes on its bearer, for the unit panel. */
      readonly stats?: StatMods;
      /** One more copy next to those already there, each with its own timer, instead of a renewal. */
      readonly copy?: true;
      /** Health it gives back a second (a heal over time). */
      readonly healPerSec?: number;
      /** What an ailment's stacks deal a second together, before armor and resistance. */
      readonly damagePerSec?: number;
    }
  | {
      readonly type: 'statusEnded';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly status: StatusId;
    }
  /** A hex pile at its cap burst (spec 0115): the hexer, and the enemy it burst on. */
  | {
      readonly type: 'hexBurst';
      readonly tick: number;
      readonly source: BattleUid;
      readonly target: BattleUid;
    }
  | { readonly type: 'itemProc'; readonly tick: number; readonly uid: BattleUid; readonly item: ItemId }
  | {
      readonly type: 'unitDied';
      readonly tick: number;
      readonly uid: BattleUid;
      readonly killer: BattleUid | null;
      /** It did not fall: it left the field (spec 0112, a pilot back in his machine). */
      readonly left?: true;
    }
  | { readonly type: 'unitRevived'; readonly tick: number; readonly uid: BattleUid; readonly hp: number }
  | { readonly type: 'overtimeStarted'; readonly tick: number }
  | {
      readonly type: 'battleEnded';
      readonly tick: number;
      readonly winner: Team;
      readonly survivors: readonly BattleUid[];
    };

export type BattleEventType = BattleEvent['type'];

/** A unit's effective stats (items, traits, buffs and debuffs applied) from `tick` until its next snapshot. */
export interface StatSnapshot {
  readonly tick: number;
  readonly uid: BattleUid;
  readonly stats: Stats;
}

export interface BattleResult {
  readonly winner: Team; // a simultaneous wipe counts as an enemy win
  readonly ticks: number;
  readonly events: readonly BattleEvent[];
  /**
   * Every unit's effective stats, logged at spawn and whenever a value changes, in tick order: what
   * the battle screen shows when a unit is inspected mid-fight.
   */
  readonly statLog: readonly StatSnapshot[];
  /** Per-unit totals for the post-battle summary and the sim report. */
  readonly stats: readonly {
    readonly uid: BattleUid;
    readonly team: Team;
    readonly def: UnitId;
    readonly damageDealt: number;
    readonly damageTaken: number;
    readonly healing: number;
    readonly survived: boolean;
    /** Its health at the end, 0 to 100 (% of its most); 0 when it fell (spec 0059 step 4). */
    readonly hpEnd: number;
    /** Its index in its team's setup list; absent for units made mid fight (summons, the risen). */
    readonly setup?: number;
  }[];
}
