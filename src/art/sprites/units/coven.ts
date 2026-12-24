/**
 * The Coven (specs 0115 and 0148): five lines of witches, a body to each, drawn by `witch()`, and the black cat.
 * A first star wears the hex's charms, a second lights it, and round a third it turns in rings.
 */
import { familiarCat, witch } from '../kit/witches';

// ---------- the Hedge Witch's line: brooms ----------

export const hedgeWitch = witch({
  unit: 'hedge_witch',
  star: 1,
  body: 'broom',
  weapon: 'hand',
  style: 'spell',
  face: 'girl',
  gear: 'crooked',
  colours: { garb: 'linen', hair: 'hairBrown', skin: 'skinLight' },
});

export const cunningWoman = witch({
  unit: 'cunning_woman',
  star: 2,
  body: 'broom',
  weapon: 'hand',
  style: 'spell',
  face: 'keen',
  gear: 'widebrim',
  colours: { garb: 'plum', hair: 'hairDark', skin: 'skinTan' },
});

export const wiseWoman = witch({
  unit: 'wise_woman',
  star: 3,
  body: 'broom',
  weapon: 'hand',
  style: 'spell',
  face: 'elder',
  gear: 'moonhat',
  colours: { garb: 'coven', hair: 'hairGrey', skin: 'skinTan' },
});

// ---------- the Crow Witch's line: feathers ----------

export const crowWitch = witch({
  unit: 'crow_witch',
  star: 1,
  body: 'crow',
  weapon: 'hand',
  style: 'spell',
  face: 'beak',
  gear: 'crowhood',
  colours: { garb: 'coven', hair: 'hairDark', skin: 'skinTan' },
});

export const rookWitch = witch({
  unit: 'rook_witch',
  star: 2,
  body: 'crow',
  weapon: 'perch',
  style: 'spell',
  face: 'rook',
  gear: 'rookcrest',
  colours: { garb: 'coven', hair: 'hairDark', skin: 'skinLight' },
});

export const ravenMother = witch({
  unit: 'raven_mother',
  star: 3,
  body: 'crow',
  weapon: 'ravenstaff',
  style: 'spell',
  face: 'pale',
  gear: 'ravenhair',
  colours: { garb: 'coven', hair: 'hairDark', skin: 'linen' },
});

// ---------- the Bog Crone's line: the swamp on her back ----------

export const bogCrone = witch({
  unit: 'bog_crone',
  star: 1,
  body: 'hag',
  weapon: 'femur',
  style: 'melee',
  face: 'hag',
  gear: 'lilypad',
  colours: { garb: 'umber', hair: 'moss', skin: 'grave' },
});

export const mireHag = witch({
  unit: 'mire_hag',
  star: 2,
  body: 'hag',
  weapon: 'billhook',
  style: 'melee',
  face: 'hag',
  gear: 'cattails',
  colours: { garb: 'plum', hair: 'moss', skin: 'stone' },
});

export const fenMother = witch({
  unit: 'fen_mother',
  star: 3,
  body: 'hag',
  weapon: 'skullflail',
  style: 'melee',
  face: 'cattle',
  gear: 'drownedhorns',
  colours: { garb: 'coven', hair: 'moss', skin: 'grave' },
});

// ---------- the Hearth Witch's line: cats ----------

export const hearthWitch = witch({
  unit: 'hearth_witch',
  star: 1,
  body: 'cats',
  weapon: 'hand',
  style: 'spell',
  face: 'girl',
  gear: 'cathood',
  colours: { garb: 'linen', hair: 'rust', skin: 'skinLight' },
});

export const hollowWitch = witch({
  unit: 'hollow_witch',
  star: 2,
  body: 'cats',
  weapon: 'hand',
  style: 'spell',
  face: 'cowl',
  gear: 'catcowl',
  colours: { garb: 'coven', hair: 'hairDark', skin: 'skinTan' },
});

export const motherOfCats = witch({
  unit: 'mother_of_cats',
  star: 3,
  body: 'cats',
  weapon: 'hand',
  style: 'spell',
  face: 'pale',
  gear: 'bonecrown',
  colours: { garb: 'coven', hair: 'hairGrey', skin: 'skinTan' },
});

export const blackCat = familiarCat('black_cat');

// ---------- the Cauldron Crone's line: the pot ----------

export const cauldronCrone = witch({
  unit: 'cauldron_crone',
  star: 1,
  body: 'cauldron',
  weapon: 'ladle',
  style: 'spell',
  face: 'hag',
  gear: 'headscarf',
  colours: { garb: 'umber', hair: 'hairGrey', skin: 'skinLight' },
});

export const witchQueen = witch({
  unit: 'witch_queen',
  star: 2,
  body: 'cauldron',
  weapon: 'bonespoon',
  style: 'spell',
  face: 'pale',
  gear: 'thorncrown',
  colours: { garb: 'coven', hair: 'hairDark', skin: 'skinLight' },
});

export const queenOfHollows = witch({
  unit: 'queen_of_hollows',
  star: 3,
  body: 'cauldron',
  weapon: 'soulspoon',
  style: 'spell',
  face: 'skull',
  gear: 'hollowcrown',
  colours: { garb: 'plum', hair: 'hairGrey', skin: 'linen' },
});
