/** The spec 0111 place games: each game's rules live in its own file here. */
import type { PlaceGame } from '../run/types';
import { chests } from './chests';
import { dice } from './dice';
import { axes } from './axes';
import { soldiers } from './soldiers';
import { pigs } from './pigs';
import { nim } from './nim';
import { auction } from './auction';
import { dig } from './dig';
import { tower } from './tower';
import { mirrors } from './mirrors';
import { stars } from './stars';
import { maze } from './maze';
import type { PlaceGameRules } from './placeRules';

export const PLACE_GAMES: { readonly [G in PlaceGame]: PlaceGameRules<G> } = {
  chests,
  dice,
  axes,
  soldiers,
  pigs,
  nim,
  auction,
  dig,
  tower,
  mirrors,
  stars,
  maze,
};

export const PLACE_GAME_IDS = Object.keys(PLACE_GAMES) as PlaceGame[];
export const isPlaceGame = (g: string): g is PlaceGame => g in PLACE_GAMES;

/** A place game's rules, widened for callers that hold a phase of any game (its setup matches `game`). */
export const rulesOf = (g: PlaceGame): PlaceGameRules<PlaceGame> =>
  PLACE_GAMES[g] as unknown as PlaceGameRules<PlaceGame>;
