import type { ActDef } from '../../core/defs';

/** Act 2 (spec 0014): the same roster, bigger budgets, the Iron Shogun at the end. */
export const act2: ActDef = {
  id: 'act2',
  name: 'The Eastern Road',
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
  arenas: ['temple_court', 'forest_glade', 'frost_hall'],
  boss: {
    unit: 'iron_shogun',
    escort: ['thera_monk', 'gokenin', 'priest', 'knight'],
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
    battleBudget: [24, 26, 28, 30, 32, 34, 37, 39, 41, 43, 45, 47, 50, 52, 0],
    eliteBudgetMult: 1.35,
    eliteItems: 2,
    enemyStatMult: [1.24, 1.26, 1.28, 1.3, 1.32, 1.34, 1.36, 1.38, 1.4, 1.42, 1.44, 1.46, 1.48, 1.5, 1],
  },
};
