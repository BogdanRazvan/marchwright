/**
 * The spec 0111 place games' panels: each game's title, rules, intro lines, verdict and play area live in its
 * own file here; `MinigameScreen` draws them through this registry.
 */
import type { ComponentType } from 'react';
import type { GameCtx, MinigamePhase, PlaceGame } from '../../core';
import { diceUi } from './Dice';
import { axesUi } from './Axes';
import { soldiersUi } from './Soldiers';
import { pigsUi } from './Pigs';
import { auctionUi } from './Auction';
import { digUi } from './Dig';
import { towerUi } from './Tower';
import { mirrorsUi } from './Mirrors';
import { starsUi } from './Stars';
import { mazeUi } from './Maze';

export type MinigameCfg = GameCtx['config']['places']['minigame'];

export interface GameUi {
  readonly title: string;
  /** One line of rules under the title on the intro. */
  readonly rules: string;
  /** The intro's "You get" line. */
  reward(cfg: MinigameCfg): string;
  /** The intro's "It costs" line, for a game that can cost gold (a stake, a trap, a bid). */
  risk?(cfg: MinigameCfg): string;
  /** How it ended, in a line. */
  verdict(ph: MinigamePhase, cfg: MinigameCfg): string;
  /**
   * For a game played in the panel and reported with `finish`: the score sent when the page reloads mid
   * game (it counts as played, so a reload is no free retry). Absent for games played move by move in the core.
   */
  readonly forfeit?: number;
  /**
   * For a game whose board should stay up when it ends: the label of the button that leaves from it. The
   * done stage then draws `Play` (frozen) instead of the separate result screen.
   */
  endLabel?(ph: MinigamePhase): string;
  /** The play area while the game runs. `finish` reports a panel game's score. */
  readonly Play: ComponentType<{ readonly ph: MinigamePhase; readonly finish: (score: number) => void }>;
}

export const PLACE_UI: { readonly [G in PlaceGame]: GameUi } = {
  dice: diceUi,
  axes: axesUi,
  soldiers: soldiersUi,
  pigs: pigsUi,
  auction: auctionUi,
  dig: digUi,
  tower: towerUi,
  mirrors: mirrorsUi,
  stars: starsUi,
  maze: mazeUi,
};
