import type { MinigameConfig } from '../core/config/types';

/** The minigames' numbers (spec 0059 steps 5 and 6, spec 0110). Every payout stays within `maxGold` (a test checks it). */
export const minigameConfig: MinigameConfig = {
  maxGold: 18,
  wager: { bets: [5, 10, 15], multMin: 1.2, multMax: 3 },
  // Spec 0110: the four panel games.
  archery: { lives: 5, window: 0.06, goldPerHit: 1 },
  bones: {
    faces: [{ gold: 1 }, { gold: 2 }, { gold: 2 }, { bones: 1 }, { gold: 3, bones: 1 }, { bones: 2 }],
    bust: 3,
    maxGold: 10,
  },
  memory: { pairs: 6, tries: 10, goldPerPair: 1, fee: 2 },
  catapult: { shots: 3, wind: 3, gold: 5 },
};
