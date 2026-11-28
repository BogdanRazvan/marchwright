/**
 * Content IDs are plain strings, cross-checked by the content validator at startup.
 * (Branded types would force casts throughout src/content for little gain.)
 */
export type UnitId = string;
export type AbilityId = string;
export type TraitId = string; // factions and classes are both traits
export type ItemId = string;
export type EventId = string;
export type ActId = string;
export type StatusId = string; // visual/stacking key for buffs and DoTs

/** Runtime instance IDs. */
export type UnitUid = number; // owned unit in a run
export type BattleUid = number; // unit inside one battle
export type NodeId = string; // `${floor}:${col}`

/** Grid cell. Battlefield is 8x8 (core/board.ts): y = 0 is the enemy back row, y = 7 the player back row. */
export interface Cell {
  readonly x: number;
  readonly y: number;
}

/**
 * A value that may differ by unit level (stars): [1 star, 2 stars, 3 stars, 4 stars, ...].
 * Shorter tables are clamped to their last entry, so [100, 150] means 150 from rare upward.
 */
export type PerLevel = readonly number[];
export type Scalar = number | PerLevel;
