import type { LandSpot } from './landSpot';
import type { GameCtx, Team, UnitId } from '../core';

export type BattleSpeed = 1 | 2 | 4;

/** Team tint in the scene (rims, rings), and members of the pixel palette (spec 0025). */
export const TEAM_COLOR = { player: '#5f9fd8', enemy: '#d0604f' } as const;
/** A traveler's colour (spec 0095): neither side's, so he reads as a hired or hostile stranger. */
export const TRAVELER_COLOR = '#e0a12c';

/** What the battle view shows of a unit right now, for the inspector panel. */
export interface UnitInspect {
  readonly uid: number;
  readonly def: string;
  readonly team: 'player' | 'enemy';
  readonly hp: number;
  readonly maxHp: number;
  readonly shield: number;
  readonly mana: number;
  readonly maxMana: number;
  readonly alive: boolean;
  /** Statuses on it now: crowd control, damage over time and buffs, by id. */
  readonly statuses: readonly string[];
  /** Ailment stack counts by element (spec 0055), e.g. { frost: 4 }. */
  readonly stacks: Readonly<Record<string, number>>;
  /** The battle tick being shown (for the stat log). */
  readonly tick: number;
}

export interface BattleViewOptions {
  ctx: GameCtx;
  /** An off-screen view that only warms shaders (spec 0070 A). */
  warm?: boolean;
  width: number; // logical px; battle views follow their container through BattleView3D.resize
  height: number; // logical px
  /**
   * 'battle' (default) plays back a battle. 'lineup' shows a static board for arranging units:
   * the same arena, lighting, models and camera controls, framed on the board, no battle playback.
   */
  mode?: 'battle' | 'lineup';
  /** Lineup only: frame the whole board, or just the player's half. */
  focus?: 'board' | 'player';
  /** Lineup only: bench slots, drawn as a row in front of the player's half (0 = no bench). */
  benchSize?: number;
  /**
   * Lineup only: how much of the view (each axis, 0..1 from the centre) the board may fill. Leave
   * room when a HUD floats over the view's edges. Default 0.97 wide, 0.95 tall.
   */
  frame?: { readonly x: number; readonly y: number };
  /**
   * Lineup only: layout pixels at the top of the view covered by a panel. The board is framed in
   * the space below them, while the arena still draws behind the panel.
   */
  insetTop?: number;
  /** Lineup only: layout pixels at the bottom covered by a dock; the board is framed above them. */
  insetBottom?: number;
  /**
   * Lineup only: the bottom cover the zoom is fitted to, when it is taller than `insetBottom`. A dock
   * that shrinks then recentres the board without changing the whole number pixel zoom.
   */
  fitInsetBottom?: number;
  /** Lineup only: pixel zoom steps further out than the default the view opens at. */
  zoomOut?: number;
  /** The board's theme, an `ArenaThemeId` (unknown ids fall back to the dungeon). */
  theme?: string;
  /** A land theme's place on the act map (spec 0072): what stands around the board. */
  land?: LandSpot;
  /** A siege wall's ladder columns (spec 0104): the castle draws a ladder at each. */
  ladders?: readonly number[];
}

/** Where a unit stands in lineup mode: a board square, or a slot on the bench row. */
export type LineupSpot =
  | { readonly kind: 'board'; readonly x: number; readonly y: number }
  | { readonly kind: 'bench'; readonly index: number };

/** A unit standing on the board or bench in lineup mode. `key` identifies it across updates. */
export interface LineupUnit {
  readonly key: number;
  readonly team: Team;
  readonly def: UnitId;
  readonly spot: LineupSpot;
  /** The god that chose it (spec 0173): its star on the ground, between faction and class. */
  readonly god?: string | undefined;
}

/** Real seconds the lineups stand still before the fight starts (display only; the sim is unchanged). */
export const PREP_SEC = 3;
