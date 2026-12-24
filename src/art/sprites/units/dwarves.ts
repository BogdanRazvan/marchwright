/**
 * The Deepforge Dwarves (specs 0112 and 0146): a body to each line, a beard to each dwarf, and a forge that burns
 * hotter with each star. Their machines are in `dwarf_works.ts`.
 */
import { dwarven } from '../kit/dwarven';

/** Anvilguard: a bald smith in an apron, behind planks. */
export const anvilguard = dwarven({
  unit: 'anvilguard',
  body: 'smith',
  weapon: 'forgehammer',
  style: 'melee',
  shield: 1,
  face: 'plain',
  beard: { cut: 'full', long: 15, wide: 8.5 },
  team: 'apron',
  bare: true,
  colours: { garb: 'linen', hair: 'hairBrown', legs: 'umber' },
});

/** Forgewarden: a welder's mask, boiler plate, and a stove pipe up his back. */
export const forgewarden = dwarven({
  unit: 'forgewarden',
  body: 'smith',
  weapon: 'sledge',
  style: 'melee',
  shield: 2,
  face: 'mask',
  beard: { cut: 'braids', long: 17, wide: 7.5, rings: true },
  team: 'apron',
  plates: 1,
  bulk: 1,
  trinkets: ['pipe'],
  colours: { garb: 'umber', armour: 'darkSteel', hair: 'rust', headwear: 'stone', legs: 'umber' },
});

/** Anvil Thane: ram's horns, brass from crown to heel, and a furnace door for a shield. */
export const anvilThane = dwarven({
  unit: 'anvil_thane',
  body: 'smith',
  weapon: 'thanehammer',
  style: 'melee',
  shield: 3,
  face: 'plain',
  gear: 'greathelm',
  beard: { cut: 'square', long: 20, wide: 9 },
  team: 'apron',
  cape: true,
  plates: 3,
  bulk: 2,
  tall: 1,
  colours: { garb: 'brass', hair: 'hairGrey', skin: 'skinTan', legs: 'darkSteel' },
});

/** Sapper: what is left of a beard, goggles, a sack of bombs. */
export const sapper = dwarven({
  unit: 'sapper',
  body: 'miner',
  weapon: 'minerpick',
  style: 'melee',
  face: 'plain',
  gear: 'singed',
  beard: { cut: 'singed', long: 8, wide: 7 },
  team: 'apron',
  bare: true,
  trinkets: ['bombs'],
  colours: { garb: 'cloth', hair: 'hairDark', legs: 'umber' },
});

/** Blastminer: a lamp on his helmet, dynamite on his chest, a lit keg on his back. */
export const blastminer = dwarven({
  unit: 'blastminer',
  body: 'miner',
  weapon: 'mattock',
  style: 'melee',
  face: 'plain',
  gear: 'lamp',
  beard: { cut: 'fork', long: 15, wide: 8, rings: true },
  team: 'coat',
  trinkets: ['keg', 'dynamite'],
  colours: { garb: 'leather', hair: 'rust', skin: 'skinTan', headwear: 'darkSteel', legs: 'darkSteel' },
});

/** Master of Mines: crystal through his helm, a hoard of it on his back, a steam drill. */
export const masterOfMines = dwarven({
  unit: 'master_of_mines',
  body: 'miner',
  weapon: 'drill',
  style: 'melee',
  face: 'goggles',
  gear: 'gemhelm',
  beard: { cut: 'braids', long: 18, wide: 8, rings: true },
  team: 'apron',
  plates: 2,
  bulk: 1,
  trinkets: ['gems'],
  colours: {
    garb: 'umber',
    hair: 'hairDark',
    skin: 'skinTan',
    headwear: 'darkSteel',
    legs: 'darkSteel',
    light: 'jade',
  },
});

/** Thunderer: a broad hat, a long coat, a blunderbuss. */
export const thunderer = dwarven({
  unit: 'thunderer',
  body: 'gunner',
  weapon: 'blunderbuss',
  style: 'shoot',
  face: 'plain',
  gear: 'brimhat',
  beard: { cut: 'point', long: 17, wide: 8 },
  team: 'coat',
  colours: { garb: 'leather', hair: 'hairDark', skin: 'skinDark', headwear: 'leather', legs: 'umber' },
});

/** Boomgunner: a moustache as wide as his shoulders, two barrels, shells enough for both. */
export const boomgunner = dwarven({
  unit: 'boomgunner',
  body: 'gunner',
  weapon: 'doublegun',
  style: 'shoot',
  face: 'plain',
  gear: 'cap',
  beard: { cut: 'whiskers', long: 9, wide: 10 },
  team: 'apron',
  plates: 2,
  bulk: 1,
  trinkets: ['cartridges'],
  colours: {
    garb: 'umber',
    armour: 'stone',
    hair: 'saffron',
    skin: 'skinDark',
    headwear: 'darkSteel',
    legs: 'umber',
  },
});

/** Thunderlord: a crest, a forked white beard, and the storm caught between two brass posts. */
export const thunderlord = dwarven({
  unit: 'thunderlord',
  body: 'gunner',
  weapon: 'stormgun',
  style: 'shoot',
  face: 'plain',
  gear: 'crest',
  beard: { cut: 'fork', long: 19, wide: 9, rings: true },
  team: 'coat',
  plates: 2,
  bulk: 1,
  tall: 1,
  trinkets: ['coils'],
  colours: { garb: 'brass', hair: 'hairGrey', skin: 'skinDark', legs: 'darkSteel' },
});

/** Tinkerer: wild hair, lenses like saucers, a whole workbench on his back. */
export const tinkerer = dwarven({
  unit: 'tinkerer',
  body: 'tinker',
  weapon: 'spanner',
  style: 'throw',
  face: 'lenses',
  gear: 'wild',
  beard: { cut: 'whiskers', long: 7, wide: 7.5 },
  team: 'overalls',
  bare: true,
  trinkets: ['tools'],
  colours: { garb: 'linen', hair: 'rust', legs: 'umber' },
});

/** Machinist: a flying cap, a gripping claw, and a third arm to hold the lamp. */
export const machinist = dwarven({
  unit: 'machinist',
  body: 'tinker',
  weapon: 'gripper',
  style: 'throw',
  face: 'goggles',
  gear: 'flightcap',
  beard: { cut: 'full', long: 14, wide: 8 },
  team: 'apron',
  trinkets: ['crane', 'gauge'],
  colours: { garb: 'leather', hair: 'hairBlond', skin: 'skinTan', headwear: 'umber', legs: 'stone' },
});

/** Grand Artificer: a top hat, four brass arms, a staff with a turning cog. */
export const grandArtificer = dwarven({
  unit: 'grand_artificer',
  body: 'tinker',
  weapon: 'cogstaff',
  style: 'throw',
  face: 'lenses',
  gear: 'tophat',
  beard: { cut: 'point', long: 22, wide: 9 },
  team: 'coat',
  trinkets: ['spider'],
  colours: { garb: 'umber', hair: 'hairGrey', headwear: 'umber', legs: 'umber' },
});

/** Mountain King: a gold crown and a hammer cut from the hill. */
export const mountainKing = dwarven({
  unit: 'mountain_king',
  body: 'king',
  weapon: 'stonehammer',
  style: 'spell',
  face: 'plain',
  gear: 'crown',
  mane: true,
  beard: { cut: 'full', long: 20, wide: 9.5 },
  team: 'robe',
  cape: true,
  colours: { garb: 'umber', armour: 'stone', hair: 'hairGrey', legs: 'umber', light: 'ember' },
});

/** High King: a peak in his crown for every hall, and the halls' great cog turning behind him. */
export const highKing = dwarven({
  unit: 'high_king',
  body: 'king',
  weapon: 'crownhammer',
  style: 'spell',
  face: 'plain',
  gear: 'highcrown',
  mane: true,
  beard: { cut: 'braids', long: 22, wide: 9, rings: true },
  team: 'robe',
  plates: 2,
  bulk: 1,
  trinkets: ['cog'],
  colours: { garb: 'brass', hair: 'hairGrey', skin: 'skinTan', legs: 'umber', light: 'ember' },
});

/** Worldbreaker: the mountain wearing a king: cracked rock, iron horns, a beard of fire. */
export const worldbreaker = dwarven({
  unit: 'worldbreaker',
  body: 'king',
  weapon: 'magmahammer',
  style: 'spell',
  face: 'ember',
  gear: 'worldhorns',
  beard: { cut: 'flame', long: 22, wide: 9 },
  team: 'robe',
  plates: 3,
  bulk: 2,
  tall: 1,
  trinkets: ['rocks', 'cracks'],
  colours: {
    garb: 'darkSteel',
    armour: 'darkSteel',
    hair: 'ember',
    headwear: 'darkSteel',
    legs: 'darkSteel',
    light: 'ember',
  },
});

/** Master Bombardier: one eye, wild hair, a mortar in his arms and the shot for it on his belt. */
export const masterBombardier = dwarven({
  unit: 'master_bombardier',
  body: 'bombardier',
  weapon: 'handmortar',
  style: 'shoot',
  face: 'patch',
  gear: 'wild',
  beard: { cut: 'fork', long: 16, wide: 8.5 },
  team: 'overalls',
  bare: true,
  trinkets: ['shot'],
  colours: { garb: 'linen', hair: 'hairBrown', skin: 'skinTan', legs: 'darkSteel' },
});

/** Siegewright: a bicorne, an officer's coat, powder and ramrod on his back, a field gun off its wheels. */
export const siegewright = dwarven({
  unit: 'siegewright',
  body: 'bombardier',
  weapon: 'siegegun',
  style: 'shoot',
  face: 'patch',
  gear: 'bicorne',
  beard: { cut: 'square', long: 14, wide: 8.5 },
  team: 'coat',
  bulk: 1,
  trinkets: ['kegs'],
  colours: { garb: 'brass', hair: 'hairDark', skin: 'skinTan', headwear: 'darkSteel', legs: 'linen' },
});

/** Doomcannon: a furnace for a helmet, a burning mortar on his back, a dragon cast in brass. */
export const doomcannon = dwarven({
  unit: 'doomcannon',
  body: 'bombardier',
  weapon: 'dragongun',
  style: 'shoot',
  face: 'furnace',
  gear: 'mortar',
  beard: { cut: 'point', long: 15, wide: 8.5 },
  team: 'apron',
  plates: 3,
  bulk: 2,
  tall: 1,
  trinkets: ['stack'],
  colours: { garb: 'umber', armour: 'darkSteel', hair: 'rust', legs: 'darkSteel' },
});

/** The pilots: the same men who sat in the machines, on their own feet. */
export const steamPilot = dwarven({
  unit: 'steam_pilot',
  body: 'pilot',
  weapon: 'spanner',
  style: 'melee',
  face: 'plain',
  gear: 'pilotcap',
  beard: { cut: 'whiskers', long: 6, wide: 7 },
  team: 'overalls',
  bare: true,
  colours: { garb: 'cloth', hair: 'hairBrown', headwear: 'leather', legs: 'umber' },
});

export const steamPilotLord = dwarven({
  unit: 'steam_pilot_lord',
  body: 'pilot',
  weapon: 'spanner',
  style: 'melee',
  face: 'plain',
  gear: 'steelcap',
  beard: { cut: 'square', long: 12, wide: 8 },
  team: 'overalls',
  trinkets: ['gauge'],
  colours: { garb: 'leather', hair: 'rust', skin: 'skinTan', headwear: 'steel', legs: 'darkSteel' },
});

export const steamPilotIron = dwarven({
  unit: 'steam_pilot_iron',
  body: 'pilot',
  weapon: 'spanner',
  style: 'melee',
  face: 'goggles',
  gear: 'coronet',
  mane: true,
  beard: { cut: 'point', long: 18, wide: 8.5 },
  team: 'overalls',
  plates: 2,
  colours: { garb: 'umber', hair: 'hairGrey', skin: 'skinTan', legs: 'darkSteel' },
});
