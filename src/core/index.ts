/** Public surface of the pure game core. UI, renderer and tools import from here. */
export * from './ids';
export type * from './stats';
export type * from './defs';
export { BATTLE_STYLES } from './defs';
export type * from './effects/types';
export type * from './config/types';
export type * from './battle/types';
export type * from './map/types';
export * from './run/types';
export { drawRunPool, unlockedFactions, unlockedFoes, type RunPool } from './run/pool';
export type { GameCtx } from './context';
export { forRun, warlordDef, warlordOffers, warlordText } from './warlord';
export { achievementText, earned, type FinishedDays } from './achievements';
export { dailyOf, dailyScore, isDay, newDailyRun, type ScoreLine } from './daily';
export { atTrial, trialText, maxTrial } from './trial';
export { createRng, hashSeed, type Rng, type RngStream } from './rng';
export {
  buildContentIndex,
  ContentError,
  recipeFor,
  buildTree,
  intoTree,
  pairKey,
  recipeKey,
  type RecipeTree,
  type IntoTree,
} from './content';
export { simulate, cheb } from './battle/simulate';
export { effectsAt, statsAt, startingStats, type EffectOn } from './battle/inspect';
export { battleMeter, type MeterRow } from './battle/meter';
export {
  cannonSpot,
  BOARD_W,
  BOARD_H,
  HALF,
  PLAYER_ROWS,
  ENEMY_ROWS,
  COLUMN_ORDER,
  standRows,
} from './board';
export {
  blocksWalk,
  placeable,
  resolveLayout,
  terrainAt,
  validateLayout,
  type LayoutDef,
  type TerrainGrid,
  type TerrainKind,
} from './terrain';
export { generateMap, availableNodes, nodeId, shiftMap, LANE_ROWS } from './map/generate';
export { actNodes, siteNodeId, SITE_ROWS } from './map/sites';
export { choices, siteDepth, siteFog, scoutsLeft, scoutBlocked, isLord } from './run/sites';
export { givesUp, reachable, type GivesUp } from './map/reach';
export { actArena, actFloorOffset, innFloors, localFloor, maxBoard } from './run/acts';
export {
  newRun,
  applyAction,
  battleEndsRun,
  currentAct,
  eventChoiceBlocked,
  eventHealthCost,
  mustYield,
  fightLossRange,
  healthLoss,
  startPlaceBattle,
  tollBlocked,
  tollTo,
} from './run/run';
export {
  battleBonus,
  bribePrice,
  choiceHidden,
  duelSide,
  eventChoices,
  guardPool,
  needsText,
  pickable,
  questRewardLines,
  pickBlocked,
  hoardAtStake,
  hoardGold,
  ransomOf,
  markedBy,
} from './run/places';
export { bossIn, bossOf, bossPaidFor, rollBossSkills, type BossPick } from './run/boss';
export { SIEGE_STAGES, siegeGoesOn, siegeRules, siegeTestInput } from './run/siege';
export { formation, ringPlace } from './run/siegeLayout';
export {
  autoItems,
  autoPitPlacement,
  bestPick,
  draftDone,
  pickBlocked as pitPickBlocked,
  pitBets,
  pitCanLeave,
  pitJoinBlocked,
  pitHalf,
  placementBlocked,
  rollPit,
  opponentPick,
} from './minigames/pit';
export { MINIGAMES } from './minigames';
export { isPlaceGame, PLACE_GAMES, PLACE_GAME_IDS, rulesOf } from './minigames/placeGames';
export type { PhaseOf, PlaceGameRules } from './minigames/placeRules';
export { isSkillGame, scoreRange, skillReward, playBlocked } from './minigames/panel';
export { teamPower, unitPower } from './run/power';
export { previewEquip, fusionTargets, craftOptions, itemAt, type EquipPreview } from './run/items';
export { askedAt, type SmithyAsk } from './run/smithy';
export { drawGods, godIds, godRule, withGods } from './gods';
export { diceAt, godPrice, godsFee, runGods, type DiceView } from './run/gods';
export { copiesToEvolve, nextSlotPrice, wouldMerge } from './run/roster';
export {
  activeFloor,
  floorsWalked,
  teamSize,
  teamSizeAt,
  boardUnits,
  benchUnits,
  boardTraits,
  reachableTraits,
  sellValue,
  canAcquire,
  isPlayerCell,
  freeBenchIndex,
  cannonCell,
  cannonOf,
  cannonBonus,
} from './run/roster';
export { autoPlace, generateEnemies } from './run/enemies';
export { serializeSave, loadSave, NEWER, OUTDATED, type LoadResult } from './run/save';
export { describe, formatAmount, renderTemplate, type TextOpts } from './text';
export { atLevel, addMods, STAT_KEYS } from './scalar';
export {
  baseStats,
  previewStats,
  teamTraits,
  thresholdMet,
  traitLevel,
  traitEffectsFor,
  traitsOf,
  unitValue,
  isCaster,
  isRanged,
  rarityName,
  type ActiveTrait,
} from './units';
