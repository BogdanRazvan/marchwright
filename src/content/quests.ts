import type { QuestDef } from '../core/defs';

/**
 * Quests a quest place offers (spec 0059 step 3). A unit goes away on one and comes back at the camp
 * the place marked ahead, changed. Numbers are tunable; `tests/places.test.ts` keeps act 1's needs
 * realistic.
 */
export const quests: Record<string, QuestDef> = {
  train_masters: {
    id: 'train_masters',
    name: 'Train with the masters',
    text: 'An old sword school takes one student for a season.',
    acts: ['act1', 'act2', 'act3'],
    minFloor: 6,
    cost: 8,
    rewards: [{ kind: 'evolve' }],
  },
  ridge_beast: {
    id: 'ridge_beast',
    name: 'Hunt the ridge beast',
    text: 'Something takes sheep on the ridge. The village pays in steel.',
    acts: ['act1', 'act2', 'act3'],
    minFloor: 3,
    needs: { classOnBoard: { trait: 'marksman', count: 1 } },
    rewards: [{ kind: 'item', tier: 2 }],
  },
  escort_pilgrims: {
    id: 'escort_pilgrims',
    name: 'Escort the pilgrims',
    text: 'Pilgrims bound for the shrine ask for a blade to walk with them.',
    acts: ['act1', 'act2', 'act3'],
    minFloor: 3,
    needs: { factionOnBoard: { trait: 'templars', count: 2 } },
    rewards: [
      { kind: 'gold', amount: 12 },
      { kind: 'stats', stats: { pct: { maxHp: 10 } } },
    ],
  },
  raid_coast: {
    id: 'raid_coast',
    name: 'Raid the coast',
    text: 'A longship leaves at dawn and has room at one oar.',
    acts: ['act1', 'act2', 'act3'],
    minFloor: 3,
    needs: { factionOnBoard: { trait: 'northmen', count: 2 } },
    rewards: [{ kind: 'gold', amount: 18 }],
  },
  carry_tribute: {
    id: 'carry_tribute',
    name: 'Carry the tribute',
    text: 'A chest of tribute must reach a hall of your unit’s own people.',
    acts: ['act1', 'act2', 'act3'],
    minFloor: 3,
    cost: 6,
    rewards: [{ kind: 'recruit' }],
  },
  walk_barrows: {
    id: 'walk_barrows',
    name: 'Walk the barrows',
    text: 'The dead keep old weapons. One of their own may walk among them.',
    acts: ['act1', 'act2', 'act3'],
    minFloor: 3,
    needs: { factionOnBoard: { trait: 'barrow', count: 1 } },
    rewards: [{ kind: 'stats', stats: { pct: { attackDamage: 15 } } }],
  },
  border_feud: {
    id: 'border_feud',
    name: 'Settle a border feud',
    text: 'Two lords of the Dynasty quarrel over a river. A neutral blade could end it.',
    acts: ['act1', 'act2', 'act3'],
    minFloor: 5,
    needs: { factionOnBoard: { trait: 'empire', count: 2 } },
    rewards: [
      { kind: 'item', tier: 2 },
      { kind: 'gold', amount: 6 },
    ],
  },
  lost_company: {
    id: 'lost_company',
    name: 'Find the lost company',
    text: 'A company went into the hills and did not come back. Someone should look.',
    acts: ['act1', 'act2', 'act3'],
    minFloor: 5,
    needs: { units: 5 },
    rewards: [{ kind: 'randomUnit', cost: 2 }],
  },
  // Spec 0161: errands paid in items.
  fetch_ore: {
    id: 'fetch_ore',
    name: 'Fetch the smith’s ore',
    text: 'A smith is out of iron, and the mine road is not safe. The pay is two pieces from the wall.',
    acts: ['act1', 'act2', 'act3'],
    minFloor: 3,
    rewards: [
      { kind: 'item', tier: 1 },
      { kind: 'item', tier: 1 },
    ],
  },
  guard_vault: {
    id: 'guard_vault',
    name: 'Guard the vault',
    text: 'A counting house wants a shield at its door until the auditors have gone.',
    acts: ['act1', 'act2', 'act3'],
    minFloor: 4,
    needs: { classOnBoard: { trait: 'vanguard', count: 2 } },
    rewards: [
      { kind: 'item', tier: 2 },
      { kind: 'gold', amount: 4 },
    ],
  },
  sunken_forge: {
    id: 'sunken_forge',
    name: 'Delve the sunken forge',
    text: 'Under the lake there is a forge that never went out. Only a veteran would come back up with what lies on its anvil.',
    acts: ['act2', 'act3'],
    minFloor: 4,
    needs: { starUnits: { stars: 2, count: 1 } },
    cost: 8,
    rewards: [{ kind: 'item', tier: 3 }],
  },
};
