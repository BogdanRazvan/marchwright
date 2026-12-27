import type { ActDef } from '../../core/defs';
import { lanes } from '../lanes';
import { sites } from '../sites';

/** Act 3 (spec 0118): the Northmen, the Orc Warbands and the Legion on the frozen road, the Frost Jarl at the end. */
export const act3: ActDef = {
  id: 'act3',
  name: 'The Frozen North',
  map: {
    floors: 15,
    columns: 7,
    // The same mix of places as act 2 (spec 0059).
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
      quest: { weight: 0, minFloor: 3, maxFloor: 14 },
      prisoner: { weight: 3, minFloor: 4, maxFloor: 14 },
      bounty: { weight: 2, minFloor: 4, maxFloor: 14 },
      siege: { weight: 2, minFloor: 8, maxFloor: 14 },
    },
    // No inns (spec 0118): each sells a board slot, and the board tops out at 13 after act 2's two.
    fixedFloors: { 1: 'battle', 10: 'treasure', 14: 'rest' },
    lanes,
    sites,
    tolls: { share: 0.036, health: 10 },
  },
  // The northern factions: costs 1-2 for battles, 2-4 for elites.
  enemyPool: [
    // Northmen.
    'raider',
    'bearsark',
    'harpooner',
    // The Orc Warbands (spec 0117).
    'grunt',
    'spear_chucker',
    'wolf_rider',
    'blood_shaman',
    // The Legion (spec 0116).
    'hastatus',
    'velite',
    'optio',
    'signifer',
  ],
  elitePool: [
    'harpooner',
    'rune_carver',
    'shieldmaiden',
    'ice_priest',
    'berserker',
    'reaver',
    'pit_brute',
    'chieftain',
    'ravager',
    'skull_hurler',
    'centurion',
    'legate',
    'princeps',
    'pilum_hurler',
  ],
  // A hall of ice, the orcs' ember pit and a captured keep.
  arenas: ['frost_hall', 'ember_pit', 'dungeon'],
  // One of these per run (spec 0153).
  bosses: [
    {
      unit: 'frost_jarl',
      escort: ['valkyrie', 'warlord', 'first_spear', 'runemaster'],
      items: ['titan_heart'],
    },
    {
      unit: 'red_warchief',
      escort: ['warlord', 'ravager', 'ravager', 'skull_hurler'],
      items: ['titan_heart'],
    },
    {
      unit: 'iron_praetor',
      escort: ['first_spear', 'first_spear', 'pilum_hurler', 'pilum_hurler'],
      items: ['titan_heart'],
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
    // Team value per floor in unit cost: carries on from act 2's last floor (61). Floor 15 is the boss.
    // Tuned with `npm run sim` toward 65% of the runs that reach act 3 surviving it.
    // 2026-12-13, spec 0032: the run pool makes merges common; budgets and stats raised to hold survival per act.
    // 2026-12-22: the act now starts at run floor 31, not 45, so its budgets are ×0.8, its stats −0.26 and the
    // boss's stat multiplier 1.13 to 0.88 (`npm run sim`: 25 to 40% whole-run win rate).
    battleBudget: [75, 79, 82, 85, 89, 92, 95, 99, 102, 105, 109, 112, 116, 120, 0],
    eliteBudgetMult: 1.15,
    eliteItems: 2,
    // 2026-12-24, spec 0153: the boss's stat multiplier went 0.88 to 2.99, and floors 1 to 14 rose by 0.3 to pay for the boss prize and the extra items (`npm run bosses`).
    // 2026-12-25, spec 0161: the boss's 2.99 to 3.15 and floors 1 to 14 up 0.04, to pay for the extra items (`npm run bosses`).
    enemyStatMult: [1.9, 1.93, 1.95, 1.98, 2.0, 2.03, 2.05, 2.08, 2.1, 2.13, 2.15, 2.18, 2.2, 2.23, 5.5],
  },
};
