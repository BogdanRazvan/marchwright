import type { ActDef } from '../../core/defs';
import { lanes } from '../lanes';
import { sites } from '../sites';

/** Act 2 (spec 0014): the same roster, bigger budgets, the Iron Shogun at the end. */
export const act2: ActDef = {
  id: 'act2',
  name: 'The Eastern Road',
  map: {
    floors: 15,
    columns: 7,
    // Spec 0059: floors 1 to 15, the boss on 15. Battles, events and elites fill most places; kinds whose
    // step isn't built yet stay at weight 0.
    kinds: {
      battle: { weight: 46, minFloor: 2, maxFloor: 14 },
      event: { weight: 14, minFloor: 2, maxFloor: 14 },
      elite: { weight: 9, minFloor: 5, maxFloor: 14 },
      minigame: { weight: 22, minFloor: 3, maxFloor: 14 },
      pit: { weight: 8, minFloor: 2, maxFloor: 14 },
      // Spec 0161: a smithy, likeliest on the Gilded Road.
      smithy: { weight: 3, minFloor: 3, maxFloor: 14 },
      rest: { weight: 5, minFloor: 5, maxFloor: 14 },
      encounter: { weight: 4, minFloor: 3, maxFloor: 14 },
      // Spec 0060: quests open quest branches only; the window bounds where a branch may start one.
      quest: { weight: 0, minFloor: 3, maxFloor: 14 },
      prisoner: { weight: 3, minFloor: 4, maxFloor: 14 },
      bounty: { weight: 2, minFloor: 4, maxFloor: 14 },
      siege: { weight: 2, minFloor: 8, maxFloor: 14 },
    },
    fixedFloors: { 1: 'battle', 7: 'inn', 9: 'inn', 10: 'treasure', 14: 'rest' },
    lanes,
    sites,
    // As often as before gold tolls went (0.12 x 0.3 of these roads).
    tolls: { share: 0.036, health: 10 },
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
  // One of these per run (spec 0153).
  bosses: [
    {
      unit: 'iron_shogun',
      escort: ['thera_monk', 'daimyo', 'cardinal', 'knight', 'chunin', 'gokenin', 'onmyoji'],
      items: ['titan_heart'],
      relic: 'duelists_cord',
    },
    {
      unit: 'pale_empress',
      escort: [
        'dread_knight',
        'bone_bishop',
        'wight_lord',
        // 2★ for a 3★ Wraith Archer (2026-12-28): she was the hardest boss of the act.
        'deadeye',
        'deadeye',
        'ghoul',
        'death_knight',
      ],
      items: ['titan_heart'],
      relic: 'empresss_locket',
    },
    {
      unit: 'fallen_grandmaster',
      escort: ['knight_brother', 'cardinal', 'marshal', 'longbowmen', 'longbowmen', 'paladin'],
      items: ['titan_heart'],
      relic: 'broken_oath',
    },
  ],
  // Spec 0109: one shared pool of events (41 with spec 0161).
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
    'pawnbroker',
    'ruined_armory',
    'fallen_star',
    'night_auction',
  ],
  scaling: {
    // Team value per floor in unit cost (recruit points); evolved units count at their cost. Floor 15 is the boss.
    // 15 floors (spec 0059): the other tables are stretched from 15 (entry i reads position i × 14 / 21 of
    // the old one, caps rounded down). The budget is not: stretched, it let the bot win 92.6% (more fights,
    // more gold, the same top budget). It keeps the old curve per floor, carries on at its late slope, and
    // leans 2% harder by the end. Tuned with `npm run sim` to hold step 1's win rate.
    // The Sun Sultanate (spec 0114) spreads the shop over seven factions, so fewer lines evolve: 9% lighter.
    // 2026-12-13: ×1.1 when a lost fight's health got a cap (25): steadier pressure, no ruinous loss.
    // 2026-12-13: ×1.46 on every floor, toward 55% of the runs that reach act 2 surviving it.
    // 2026-12-13, spec 0032: the run pool makes merges common; budgets and stats raised to hold survival per act.
    // 2026-12-22: the act now starts at run floor 16, not 23, so its budgets are ×0.72, its stats −0.24 and the
    // boss's stat multiplier 1.1 to 0.88 (`npm run sim`: 25 to 40% whole-run win rate).
    // 2026-12-27, the user's ask: no hidden percentage. What enemies had in extra health and attack damage they now
    // field as more units, stars and items, at the same difficulty (`npm run gauntlet`); see docs/PLAN.md.
    // 2026-12-27, the user's ask: floors 10 to 14 (run floors 25 to 29) climb by 1 or 2 a floor, no longer 3 to 7. The
    // last fights were harder than the boss, and a few floors without a fight left a warband hopelessly behind.
    // 2026-12-28, the user's ask: floors 12 to 14 (run floors 27 to 29) are lighter, in budget, 3★ units and items. A
    // floor 27 elite fielded five 3★ units where the user's warbands mostly held none or one (`docs/PLAN.md`).
    battleBudget: [46, 51, 55, 60, 65, 70, 76, 80, 85, 85, 86, 62, 63, 64, 0],
    eliteBudgetMult: 1.2,
    // 2026-12-28, the user's ask: without a cap the budget went straight into 3★ units, about 5 by floor 8 where the
    // user's own warbands held none or one.
    threeStarCap: [1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 2, 2, 2, 2],
    // Under the same cap an elite was no stronger than a battle.
    eliteThreeStarBonus: 1,
    extraUnits: [1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 0],
    enemyItems: [7, 8, 8, 9, 9, 9, 10, 10, 11, 11, 12, 9, 9, 10, 13],
    itemTier: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    eliteItems: 2,
    enemyStatMult: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
};
