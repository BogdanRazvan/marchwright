import type { ActDef } from '../../core/defs';
import { lanes } from '../lanes';
import { sites } from '../sites';

export const act1: ActDef = {
  id: 'act1',
  name: 'The Ember Marches',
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
  // One of these per run (spec 0153).
  bosses: [
    {
      unit: 'ashen_marshal',
      // 2026-12-28: a 1★ Foot Archer for the second Longbowmen, as middling warbands all but always lost here.
      escort: ['marshal', 'marshal', 'longbowmen', 'foot_archer', 'priest', 'chunin'],
      items: ['titan_heart'],
      relic: 'cinder_standard',
    },
    {
      unit: 'hollow_king',
      escort: ['grave_wight', 'deadeye', 'deadeye', 'ghoul', 'bone_bishop'],
      items: ['titan_heart'],
      relic: 'gravebinders_ring',
    },
    {
      unit: 'masterless_blade',
      escort: ['chunin', 'chunin', 'gokenin', 'bhikkhu_monk', 'longbowmen'],
      items: ['titan_heart'],
      relic: 'masterless_edge',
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
    // 2026-12-13: floors 8 to 14 ×0.9, toward the target survival per act (act 1 47%, act 2 55%, act 3 65%).
    // 2026-12-13, spec 0032: the run pool makes merges common; budgets and stats raised to hold survival per act.
    // 2026-12-22: 15-floor acts kept the old floor-22 boss team, so the boss's stat multiplier fell 1.12 to
    // 0.75 and floors 1 to 14 lost 0.04, back toward the act survival targets (`npm run sim`).
    // 2026-12-26, the user's ask (act 1 too easy): floors 4 to 14 about ×1.15, and up to 0.3 more stats below.
    // Lost fights pay no gold, so the boss pays 35 instead of 15 (`economy.bossGold`) and acts 2 and 3 stay put.
    // 2026-12-27, the user's ask: no hidden percentage. What enemies had in extra health and attack damage they now
    // field as more units, stars and items, at the same difficulty (`npm run gauntlet`); see docs/PLAN.md.
    // 2026-12-28: floors 6 to 14 down (were 21 to 42) to just above what the star caps let a battle field. Battles stay as
    // they are, and a siege's three fights, shares of this, differ again.
    battleBudget: [4, 7, 8, 13, 17, 17, 18, 19, 20, 22, 22, 23, 25, 26, 0],
    eliteBudgetMult: 1.25,
    extraUnits: [0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0],
    enemyItems: [0, 0, 1, 2, 3, 4, 5, 5, 6, 6, 7, 7, 8, 8, 5],
    itemTier: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    eliteItems: 1,
    enemyStatMult: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    // Star caps (2026-12-01): early enemies fielded more 2★ units than a fresh warband can own (fight 2
    // the wall, early elites near hopeless). Tuned with `npm run sim`. 2026-12-02: raised a floor or two
    // sooner from floor 4 (a run with a 3★ by floor 7 won every fight); floor 2 stays 1★ only.
    // 2026-12-28, the user's ask: two fewer from floor 7 and one fewer on floor 6, as the user's warbands won 42 to 48% of
    // these battles against 67% of the bosses. The budget was no lever: without 3★ units this cap bound first.
    evolvedCap: [0, 0, 0, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 7],
    // 2026-12-28, the user's ask: no 3★ enemy in act 1 (was one from floor 7, two from 12). A 3★ Daimyo in a floor 8
    // elite beat the user's warband in every replay; they come from act 2 on.
    threeStarCap: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    eliteEvolvedBonus: 1,
  },
};
