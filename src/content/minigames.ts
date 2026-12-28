import type { MinigameConfig } from '../core/config/types';

/** The minigames' numbers (spec 0059 steps 5 and 6, spec 0110). Every payout stays within `maxGold` (a test checks it). */
export const minigameConfig: MinigameConfig = {
  maxGold: 18,
  wager: {
    // 2026-12-28: a bet of 3, as at the draft: 5 kept many a warband out.
    bets: [3, 5, 10, 15],
    payMult: 2,
    // 2026-12-28: double or nothing alone paid about 0 gold a visit and lost to the draft by 6% of win rate.
    purse: { win: 7, loss: 5 },
    match: { pairs: 3, budgetMult: 0.6, trials: 40, step: 10, checks: 30, within: 0.1 },
  },
  // Spec 0110: the four panel games.
  bones: {
    faces: [{ gold: 1 }, { gold: 2 }, { gold: 2 }, { bones: 1 }, { gold: 3, bones: 1 }, { bones: 2 }],
    bust: 3,
    maxGold: 10,
  },
  memory: { pairs: 6, tries: 10, goldPerPair: 1, fee: 2 },
  catapult: { shots: 3, wind: 3, gold: 5 },
  // Spec 0111: twelve more place games.
  dice: { rounds: 5, gold: 2 },
  axes: { throws: 8, gold: 1, allGold: 10, rivals: 2, gap: 16, periodMs: 3200, speedUpMs: 220 },
  soldiers: { rounds: 3, count: 12, seconds: 5, gold: 3 },
  pigs: {
    stakes: [2, 4, 6],
    odds: [2, 3, 4, 5],
    names: ['Old Turnip', 'Lady Mud', 'Sir Trotter', 'Little Ham'],
    seconds: 12,
    winAt: 0.75,
  },
  auction: { lots: 3, itemTier: 1, itemValue: [0, 5, 9], bidLow: 0.4, bidHigh: 1 },
  dig: { size: 6, digs: 6, chestGold: 8, coins: 5, coinGold: 1, traps: 5, trapGold: [1, 2] },
  tower: { stones: 12, gold: 1, baseWidth: 0.28, periodMs: 1250, speedUpMs: 65, minWidth: 0.04 },
  mirrors: {
    size: 6,
    towers: 3,
    gold: 3,
    seconds: 30,
    mirrors: 8,
    walls: 5,
    minTurns: 4,
    maxTurns: 6,
    spare: 1,
  },
  stars: { count: 9, decoys: 9, showMs: 2000, gold: 1, allGold: 4 },
  maze: {
    seconds: 30,
    size: 7,
    coinGold: 1,
    exitGold: 5,
    walls: 12,
    coins: 3,
    minTilts: 3,
    maxTilts: 7,
    spare: 2,
  },
};
