import type { ActDef } from '../../core/defs';
import { lanes } from '../lanes';
import { sites } from '../sites';

export const act1: ActDef = {
  id: 'act1',
  name: 'The Ember Marches',
  map: {
    floors: 22,
    columns: 7,
    // Spec 0059: floors 1 to 22, the boss on 22. Battles, events and elites fill most places; kinds whose
    // step isn't built yet stay at weight 0.
    kinds: {
      battle: { weight: 46, minFloor: 2, maxFloor: 20 },
      event: { weight: 14, minFloor: 2, maxFloor: 20 },
      elite: { weight: 9, minFloor: 5, maxFloor: 20 },
      minigame: { weight: 22, minFloor: 3, maxFloor: 20 },
      pit: { weight: 8, minFloor: 2, maxFloor: 20 },
      rest: { weight: 5, minFloor: 5, maxFloor: 19 },
      encounter: { weight: 4, minFloor: 3, maxFloor: 20 },
      // Spec 0060: quests open quest branches only; the window bounds where a branch may start one.
      quest: { weight: 0, minFloor: 3, maxFloor: 17 },
      prisoner: { weight: 3, minFloor: 4, maxFloor: 20 },
      bounty: { weight: 2, minFloor: 4, maxFloor: 18 },
      siege: { weight: 2, minFloor: 8, maxFloor: 20 },
    },
    fixedFloors: { 1: 'battle', 7: 'inn', 10: 'treasure', 17: 'inn', 21: 'rest' },
    lanes,
    sites,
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
  // Spec 0109: one shared pool of 37 events.
  eventPool: [
    'wayside_shrine',
    'mercenary_camp',
    'old_forge',
    'training_grounds',
    'deserter',
    'cursed_hoard',
    'healers_hut',
    'smugglers_cart',
    'dice_den',
    'rival_warband',
    'ferry',
    'old_master',
    'pilgrim_caravan',
    'seer',
    'bridge_toll',
    'sealed_crates',
    'plague_village',
    'beached_longship',
    'tea_house',
    'tourney',
    'wolf_pack',
    'alchemist',
    'siege_camp',
    'crossroads',
    'lost_child',
    'storm_pass',
    'bandit_ambush',
    'oracle_bones',
    'wandering_bard',
    'collapsed_mine',
    'bone_market',
    'holmgang',
    'knights_grave',
    'merchant_prince',
    'ghost_regiment',
    'dojo',
    'mirror_pool',
  ],
  scaling: {
    // Team value per floor in unit cost (recruit points); evolved units count at their cost. Floor 22 is the boss.
    // 22 floors (spec 0059): the other tables are stretched from 15 (entry i reads position i × 14 / 21 of
    // the old one, caps rounded down). The budget is not: stretched, it let the bot win 92.6% (more fights,
    // more gold, the same top budget). It keeps the old curve per floor, carries on at its late slope, and
    // leans 2% harder by the end. Tuned with `npm run sim` to hold step 1's win rate.
    // The Sun Sultanate (spec 0114) spreads the shop over seven factions, so fewer lines evolve: 9% lighter.
    // 2026-12-13: ×1.1 when a lost fight's health got a cap (25): steadier pressure, no ruinous loss.
    // 2026-12-13: floors 8 to 21 ×0.9, toward the target survival per act (act 1 47%, act 2 55%, act 3 65%).
    // 2026-12-13, spec 0032: the run pool makes merges common; budgets and stats raised to hold survival per act.
    battleBudget: [4, 9, 10, 16, 15, 16, 18, 19, 20, 22, 25, 26, 29, 31, 35, 38, 39, 41, 45, 48, 50, 0],
    eliteBudgetMult: 1.15,
    eliteItems: 2,
    enemyStatMult: [
      1.12, 1.12, 1.12, 1.12, 1.13, 1.15, 1.16, 1.18, 1.2, 1.21, 1.22, 1.24, 1.25, 1.27, 1.29, 1.3, 1.31,
      1.33, 1.34, 1.36, 1.29, 1.12,
    ],
    // Star caps (2026-12-01): early enemies fielded more 2★ units than a fresh warband can own (fight 2
    // the wall, early elites near hopeless). Tuned with `npm run sim`. 2026-12-02: raised a floor or two
    // sooner from floor 4 (a run with a 3★ by floor 7 won every fight); floor 2 stays 1★ only.
    evolvedCap: [0, 0, 0, 1, 1, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 7],
    threeStarCap: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3],
    eliteEvolvedBonus: 1,
    leftoverToStats: 0.3,
  },
};
