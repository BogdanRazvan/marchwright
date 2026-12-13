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
    battleBudget: [53, 55, 56, 58, 60, 62, 63, 65, 67, 68, 70, 72, 73, 75, 77, 78, 80, 82, 84, 85, 87, 0],
    eliteBudgetMult: 1.35,
    eliteItems: 2,
    enemyStatMult: [
      1.46, 1.47, 1.48, 1.49, 1.5, 1.51, 1.52, 1.53, 1.54, 1.55, 1.56, 1.57, 1.58, 1.59, 1.6, 1.61, 1.62,
      1.63, 1.64, 1.65, 1.55, 1,
    ],
  },
};
