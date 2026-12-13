import type { ActDef } from '../../core/defs';
import { lanes } from '../lanes';
import { sites } from '../sites';

/** Act 3 (spec 0118): the Northmen, the Orc Warbands and the Legion on the frozen road, the Frost Jarl at the end. */
export const act3: ActDef = {
  id: 'act3',
  name: 'The Frozen North',
  map: {
    floors: 22,
    columns: 7,
    // The same mix of places as act 2 (spec 0059).
    kinds: {
      battle: { weight: 46, minFloor: 2, maxFloor: 20 },
      event: { weight: 14, minFloor: 2, maxFloor: 20 },
      elite: { weight: 9, minFloor: 5, maxFloor: 20 },
      minigame: { weight: 22, minFloor: 3, maxFloor: 20 },
      pit: { weight: 8, minFloor: 2, maxFloor: 20 },
      rest: { weight: 5, minFloor: 5, maxFloor: 19 },
      encounter: { weight: 4, minFloor: 3, maxFloor: 20 },
      quest: { weight: 0, minFloor: 3, maxFloor: 17 },
      prisoner: { weight: 3, minFloor: 4, maxFloor: 20 },
      bounty: { weight: 2, minFloor: 4, maxFloor: 18 },
      siege: { weight: 2, minFloor: 8, maxFloor: 20 },
    },
    // No inns (spec 0118): each sells a board slot, and the board tops out at 13 after act 2's two.
    fixedFloors: { 1: 'battle', 10: 'treasure', 21: 'rest' },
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
  boss: {
    unit: 'frost_jarl',
    escort: ['valkyrie', 'warlord', 'first_spear', 'runemaster'],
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
    // Team value per floor in unit cost: carries on from act 2's last floor (61). Floor 22 is the boss.
    // Tuned with `npm run sim` toward 65% of the runs that reach act 3 surviving it.
    // 2026-12-13, spec 0032: the run pool makes merges common; budgets and stats raised to hold survival per act.
    battleBudget: [58, 61, 62, 64, 66, 68, 69, 72, 74, 75, 77, 79, 80, 82, 85, 86, 88, 90, 92, 94, 96, 0],
    eliteBudgetMult: 1.35,
    eliteItems: 2,
    enemyStatMult: [
      1.65, 1.66, 1.67, 1.68, 1.71, 1.72, 1.73, 1.74, 1.75, 1.77, 1.78, 1.79, 1.8, 1.81, 1.82, 1.83, 1.84,
      1.85, 1.86, 1.87, 1.77, 1.13,
    ],
  },
};
