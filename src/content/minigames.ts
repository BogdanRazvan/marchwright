import type { MinigameConfig } from '../core/config/types';
import type { PuzzleDef } from '../core/defs';

/** The minigames' numbers (spec 0059 steps 5 and 6). Every table stays within `maxGold` (a test checks it). */
export const minigameConfig: MinigameConfig = {
  maxGold: 18,
  wager: { bets: [5, 10, 15], multMin: 1.2, multMax: 3 },
  puzzle: { units: 3, itemTier: 2 },
  gauntlet: { counts: [2, 3, 4], budget: [0.3, 0.5, 0.7], gold: [4, 6, 8] },
  brawl: { sizes: [2, 3], gold: 10, attackPct: 5 },
  // Spec 0059 step 6: the panel games.
  archery: { shots: 3, window: 0.06, gold: [0, 4, 9, 15] },
  bones: { faces: 6 },
  memory: { pairs: 6, tries: 10, goldPerPair: 2 },
  shell: { cups: 3, swaps: [4, 6, 8], gold: [4, 9, 16] },
  arrows: { seconds: 15, count: 20, base: 15 },
  catapult: { shots: 3, wind: 3, gold: [0, 5, 11, 18], itemTier: 1 },
  bridge: { seconds: 12, gusts: 5, itemTier: 2 },
};

/**
 * Puzzle board lines (spec 0059 step 5): set enemy lines your 3 strongest units must beat. Enemy cells are
 * rows 0 (back) to 3 (front); they get the floor's scaling.
 */
export const puzzles: Record<string, PuzzleDef> = {
  archer_nest: {
    id: 'archer_nest',
    name: 'The Archer Nest',
    hint: 'Three bows behind one shield. Reach the back row fast.',
    line: [
      { def: 'squire', x: 3, y: 3 },
      { def: 'foot_archer', x: 1, y: 0 },
      { def: 'foot_archer', x: 4, y: 0 },
      { def: 'foot_archer', x: 6, y: 0 },
    ],
  },
  shield_wall: {
    id: 'shield_wall',
    name: 'The Shield Wall',
    hint: 'A wall of blades across the front. Break one end and roll it up.',
    line: [
      { def: 'ashigaru', x: 2, y: 3 },
      { def: 'ashigaru', x: 3, y: 3 },
      { def: 'ashigaru', x: 4, y: 3 },
      { def: 'monk', x: 3, y: 1 },
    ],
  },
  barrow_pit: {
    id: 'barrow_pit',
    name: 'The Barrow Pit',
    hint: 'The dead get up again. Kill the one who raises them first.',
    line: [
      { def: 'shambler', x: 2, y: 3 },
      { def: 'shambler', x: 5, y: 3 },
      { def: 'gravedigger', x: 3, y: 1 },
      { def: 'bone_archer', x: 6, y: 0 },
    ],
  },
  shadow_corners: {
    id: 'shadow_corners',
    name: 'Shadows in the Corners',
    hint: 'Blades wait on both flanks. Keep your carry out of the corners.',
    line: [
      { def: 'genin', x: 0, y: 3 },
      { def: 'genin', x: 7, y: 3 },
      { def: 'scout', x: 0, y: 1 },
      { def: 'scout', x: 7, y: 1 },
    ],
  },
};
