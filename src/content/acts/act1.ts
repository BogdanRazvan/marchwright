import type { ActDef } from '../../core/defs';

export const act1: ActDef = {
  id: 'act1',
  name: 'The Ember Marches',
  map: {
    floors: 15,
    columns: 7,
    paths: 6,
    treasureFloor: 8,
    minEliteRestFloor: 5,
    weights: { battle: 50, event: 20, shop: 12, elite: 10, rest: 9 },
  },
  // Templars and the Eastern Dynasty (the factions with drawn characters); costs 1-2 for battles,
  // 2-4 for elites.
  enemyPool: [
    'squire',
    'foot_archer',
    'genin',
    'scout',
    'monk',
    'samanera_monk',
    'ashigaru',
    'marshal',
    'longbowmen',
    'chunin',
    // The Barrow Host (spec 0050).
    'barrow_wight',
    'gravedigger',
    'bone_archer',
    // The Barrow Host's later commons and rares (spec 0052).
    'shambler',
    'fallen_knight',
    'bone_priest',
  ],
  elitePool: [
    'scout',
    'monk',
    'samanera_monk',
    'ashigaru',
    'marshal',
    'longbowmen',
    'knight',
    'priest',
    'chunin',
    'gokenin',
    'bhikkhu_monk',
    'grave_wight',
    'deadeye',
    'ghoul',
    'death_knight',
    'bone_bishop',
  ],
  // Board themes (2026-12-03): one of these for the whole act, picked by the run's seed.
  arenas: ['dungeon', 'cathedral', 'ember_pit'],
  boss: {
    unit: 'ashen_marshal',
    escort: ['marshal', 'longbowmen', 'priest', 'chunin'],
    items: ['titan_heart'],
  },
  eventPool: [
    'wayside_shrine',
    'mercenary_camp',
    'old_forge',
    'training_grounds',
    'deserter',
    'cursed_hoard',
    'healers_hut',
    'smugglers_cart',
  ],
  scaling: {
    // Team value per floor in unit cost (recruit points); evolved units count at their cost. Floor 15 is the boss.
    battleBudget: [3, 6, 7, 12, 14, 16, 17, 20, 22, 24, 27, 28, 32, 35, 0],
    eliteBudgetMult: 1.15,
    eliteItems: 2,
    enemyStatMult: [1, 1, 1, 1.02, 1.04, 1.06, 1.08, 1.1, 1.12, 1.14, 1.16, 1.18, 1.2, 1.22, 1],
    // Star caps (2026-12-01): early enemies fielded more 2★ units than a fresh warband can own (fight 2
    // the wall, early elites near hopeless). Tuned with `npm run sim`. 2026-12-02: raised a floor or two
    // sooner from floor 4 (a run with a 3★ by floor 7 won every fight); floor 2 stays 1★ only.
    evolvedCap: [0, 0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 7],
    threeStarCap: [0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3],
    eliteEvolvedBonus: 1,
    leftoverToStats: 0.3,
  },
};
