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
  ],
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
    battleBudget: [3, 5, 6, 10, 12, 13, 14, 16, 18, 19, 22, 23, 26, 28, 0],
    eliteBudgetMult: 1.35,
    eliteItems: 2,
    enemyStatMult: [1, 1, 1, 1.02, 1.04, 1.06, 1.08, 1.1, 1.12, 1.14, 1.16, 1.18, 1.2, 1.22, 1],
  },
};
