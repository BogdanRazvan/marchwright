/**
 * The Dragon Cult (specs 0122 and 0154): six lines, a body to each, drawn by `cultist()`; the kobolds they dig up;
 * and the egg, with the three dragons it can hatch into, drawn in `kit/dragons.ts`. The dragon comes through in
 * them with each star.
 */
import { cultist, cultKeys } from '../kit/cultists';
import { dragon, dragonsEgg } from '../kit/dragons';

// ---------- the Acolyte's line: the fire on a stick ----------

export const acolyte = cultist({
  unit: 'acolyte',
  star: 1,
  body: 'votary',
  weapon: 'lampstaff',
  face: 'young',
  gear: 'cowl',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const zealot = cultist({
  unit: 'zealot',
  star: 2,
  body: 'votary',
  weapon: 'brazierstaff',
  face: 'branded',
  gear: 'band',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const dragonPriest = cultist({
  unit: 'dragon_priest',
  star: 3,
  body: 'votary',
  weapon: 'wyrmstaff',
  face: 'priest',
  gear: 'skullmitre',
  skin: 'skinTan',
  hair: 'hairGrey',
});

// ---------- the Scale Guard's line: the wall round the egg ----------

export const scaleGuard = cultist({
  unit: 'scale_guard',
  star: 1,
  body: 'scale',
  weapon: 'sawblade',
  shield: 'scales',
  face: 'guard',
  gear: 'scalecap',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const wyrmGuard = cultist({
  unit: 'wyrm_guard',
  star: 2,
  body: 'scale',
  weapon: 'fangspear',
  shield: 'maw',
  face: 'grim',
  gear: 'finhelm',
  skin: 'skinTan',
  hair: 'hairBrown',
});

export const dragonKnight = cultist({
  unit: 'dragon_knight',
  star: 3,
  body: 'scale',
  weapon: 'wyrmsword',
  gear: 'dragonhelm',
});

// ---------- the Ember Monk's line: bare hands ----------

export const emberMonk = cultist({
  unit: 'ember_monk',
  star: 1,
  body: 'breath',
  weapon: 'hand',
  face: 'monk',
  gear: 'topknot',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const flameTongue = cultist({
  unit: 'flame_tongue',
  star: 2,
  body: 'breath',
  weapon: 'hand',
  face: 'smoking',
  gear: 'nubs',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const dragonBreath = cultist({
  unit: 'dragon_breath',
  star: 3,
  body: 'breath',
  weapon: 'hand',
  face: 'burning',
  gear: 'firehair',
  skin: 'skinTan',
  scales: 'crimson',
});

// ---------- the kobolds: the hoard's diggers ----------

export const koboldDigger = cultist({
  unit: 'kobold_digger',
  star: 1,
  body: 'kobold',
  weapon: 'digspade',
  scales: 'saffron',
  wings: 'crimson',
});

export const koboldChief = cultist({
  unit: 'kobold_chief',
  star: 2,
  body: 'kobold',
  weapon: 'bonespear',
  scales: 'rust',
  wings: 'ember',
});

export const koboldKing = cultist({
  unit: 'kobold_king',
  star: 3,
  body: 'cart',
  weapon: 'stolensword',
  scales: 'horseChestnut',
  wings: 'ember',
});

export const kobold = cultist({
  unit: 'kobold',
  star: 1,
  body: 'kobold',
  weapon: 'pickaxe',
  shield: 'lid',
  pup: true,
  scales: 'umber',
  wings: 'saffron',
});

// ---------- the Hoard Keeper's line: the money ----------

export const hoardKeeper = cultist({
  unit: 'hoard_keeper',
  star: 1,
  body: 'hoard',
  weapon: 'coinstaff',
  face: 'jowls',
  gear: 'coincap',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const goldWarden = cultist({
  unit: 'gold_warden',
  star: 2,
  body: 'hoard',
  weapon: 'balance',
  face: 'clerk',
  gear: 'broadhat',
  skin: 'skinTan',
  hair: 'hairGrey',
});

export const treasurer = cultist({
  unit: 'treasurer',
  star: 3,
  body: 'hoard',
  weapon: 'greatkey',
  face: 'miser',
  gear: 'goldmitre',
  skin: 'skinTan',
  hair: 'hairGrey',
  scales: 'gold',
});

// ---------- the Wyvern Rider's line: from above ----------

export const wyvernRider = cultist({
  unit: 'wyvern_rider',
  star: 1,
  body: 'rider',
  weapon: 'skylance',
  face: 'flyer',
  gear: 'goggles',
  skin: 'skinLight',
  hair: 'hairBrown',
  scales: 'stone',
  wings: 'cult',
});

export const skyLancer = cultist({
  unit: 'sky_lancer',
  star: 2,
  body: 'rider',
  weapon: 'goldlance',
  face: 'lancer',
  gear: 'winghelm',
  skin: 'skinTan',
  hair: 'hairDark',
  scales: 'cult',
  wings: 'gold',
});

export const wyrmLord = cultist({
  unit: 'wyrm_lord',
  star: 3,
  body: 'rider',
  weapon: 'wyrmlance',
  face: 'lord',
  gear: 'horncrown',
  hair: 'hairGrey',
  scales: 'darkSteel',
  wings: 'ember',
});

// ---------- the egg, and what is in it ----------

export const dragonEgg = dragonsEgg('dragon_egg', cultKeys('dragon_egg'));

export const dragonWhelp = dragon(
  'dragon_whelp',
  cultKeys('dragon_whelp', { scales: 'cult', wings: 'ember' }),
  { legs: 4, leg: 9, long: 13, deep: 6, neck: 9, wing: 17, tail: 16, z: 0.96, horns: 0 },
  { w: 92, h: 60, ax: 38 },
);

export const drake = dragon(
  'drake',
  cultKeys('drake', { scales: 'cult', wings: 'ember' }),
  { legs: 4, leg: 16, long: 23, deep: 8.4, neck: 19, wing: 38, tail: 32, z: 1.1, horns: 1 },
  { w: 142, h: 92, ax: 58 },
);

export const greatDragon = dragon(
  'great_dragon',
  cultKeys('great_dragon', { scales: 'crimson', wings: 'cult' }),
  {
    legs: 4,
    leg: 22,
    long: 34,
    deep: 12.6,
    neck: 29,
    wing: 58,
    tail: 46,
    z: 1.54,
    horns: 2,
    barding: true,
    molten: true,
  },
  { w: 200, h: 128, ax: 82 },
);
