/**
 * The Legion (specs 0116 and 0149): six lines, a body to each, drawn by `legionary()`, and the standards their
 * bearers plant. Iron at one star, gilded at two; by three the gold has turned to light.
 */
import { legionary, plantedStandard } from '../kit/legion';

// ---------- the Hastatus's line: the tower shield ----------

export const hastatus = legionary({
  unit: 'hastatus',
  star: 1,
  body: 'wall',
  weapon: 'hasta',
  style: 'melee',
  face: 'boy',
  gear: 'helm',
  crest: 'feathers',
  chest: 'mail',
  colours: { armour: 'darkSteel', skin: 'skinLight', hair: 'hairBrown' },
});

export const princeps = legionary({
  unit: 'princeps',
  star: 2,
  body: 'wall',
  weapon: 'gladius',
  style: 'melee',
  face: 'stern',
  gear: 'bossed',
  crest: 'brush',
  chest: 'bands',
  colours: { armour: 'stone', skin: 'skinTan', hair: 'hairDark' },
});

export const triarius = legionary({
  unit: 'triarius',
  star: 3,
  body: 'wall',
  weapon: 'goldhasta',
  style: 'melee',
  face: 'greybeard',
  gear: 'gildhelm',
  crest: 'brush',
  chest: 'bands',
  colours: { armour: 'gold', skin: 'skinTan', hair: 'hairGrey' },
});

// ---------- the Velite's line: pila ----------

export const velite = legionary({
  unit: 'velite',
  star: 1,
  body: 'thrower',
  weapon: 'pilum',
  style: 'throw',
  face: 'runner',
  gear: 'curls',
  chest: 'mail',
  colours: { armour: 'leather', skin: 'skinTan', hair: 'hairDark' },
});

export const pilumHurler = legionary({
  unit: 'pilum_hurler',
  star: 2,
  body: 'thrower',
  weapon: 'heavypilum',
  style: 'throw',
  face: 'bearded',
  gear: 'headband',
  chest: 'bare',
  colours: { armour: 'leather', skin: 'skinDark', hair: 'hairDark' },
});

export const lancerPrimus = legionary({
  unit: 'lancer_primus',
  star: 3,
  body: 'thrower',
  weapon: 'goldpilum',
  style: 'throw',
  face: 'stern',
  gear: 'wingcap',
  chest: 'muscle',
  colours: { armour: 'gold', skin: 'skinLight', hair: 'hairBrown' },
});

// ---------- the Centurion's line: the crest from ear to ear ----------

export const centurion = legionary({
  unit: 'centurion',
  star: 1,
  body: 'officer',
  weapon: 'gladius',
  offhand: 'vine',
  style: 'melee',
  face: 'stern',
  gear: 'helm',
  crest: 'fan',
  chest: 'mail',
  colours: { armour: 'darkSteel', skin: 'skinTan', hair: 'hairDark' },
});

export const firstSpear = legionary({
  unit: 'first_spear',
  star: 2,
  body: 'officer',
  weapon: 'spatha',
  offhand: 'vine',
  style: 'melee',
  face: 'scarred',
  gear: 'bossed',
  crest: 'fan',
  chest: 'bands',
  colours: { armour: 'stone', skin: 'skinDark', hair: 'hairDark' },
});

export const tribune = legionary({
  unit: 'tribune',
  star: 3,
  body: 'officer',
  weapon: 'goldgladius',
  offhand: 'vine',
  style: 'melee',
  face: 'noble',
  gear: 'gildhelm',
  crest: 'fan',
  chest: 'muscle',
  colours: { armour: 'gold', skin: 'skinLight', hair: 'hairBrown' },
});

// ---------- the Optio's line: the sword drill ----------

export const optio = legionary({
  unit: 'optio',
  star: 1,
  body: 'blade',
  weapon: 'gladius',
  offhand: 'knobstaff',
  style: 'melee',
  face: 'boy',
  gear: 'helm',
  crest: 'feathers',
  chest: 'bands',
  colours: { armour: 'stone', skin: 'skinTan', hair: 'hairDark' },
});

export const tesserarius = legionary({
  unit: 'tesserarius',
  star: 2,
  body: 'blade',
  weapon: 'gladius',
  offhand: 'gladius',
  style: 'melee',
  face: 'stern',
  gear: 'visor',
  crest: 'brush',
  chest: 'mail',
  colours: { armour: 'darkSteel', skin: 'skinDark', hair: 'hairDark' },
});

export const evocatus = legionary({
  unit: 'evocatus',
  star: 3,
  body: 'blade',
  weapon: 'goldgladius',
  offhand: 'gladius',
  style: 'melee',
  face: 'patch',
  gear: 'whitemane',
  chest: 'muscle',
  colours: { armour: 'leather', skin: 'skinLight', hair: 'hairGrey' },
});

// ---------- the Signifer's line: the standard bearers ----------

export const signifer = legionary({
  unit: 'signifer',
  star: 1,
  body: 'bearer',
  weapon: 'signum',
  style: 'spell',
  face: 'woman',
  gear: 'braids',
  chest: 'mail',
  colours: { armour: 'darkSteel', skin: 'skinLight', hair: 'hairBrown' },
});

export const aquilifer = legionary({
  unit: 'aquilifer',
  star: 2,
  body: 'bearer',
  weapon: 'aquila',
  style: 'spell',
  face: 'matron',
  gear: 'veil',
  chest: 'mail',
  colours: { armour: 'stone', skin: 'skinTan', hair: 'hairDark' },
});

export const eagleBearer = legionary({
  unit: 'eagle_bearer',
  star: 3,
  body: 'bearer',
  weapon: 'sunaquila',
  style: 'spell',
  face: 'woman',
  gear: 'eaglehelm',
  chest: 'muscle',
  colours: { armour: 'gold', skin: 'skinDark', hair: 'hairDark' },
});

// ---------- the Legate's line: the generals ----------

export const legate = legionary({
  unit: 'legate',
  star: 1,
  body: 'general',
  weapon: 'gladius',
  style: 'melee',
  face: 'noble',
  gear: 'helm',
  crest: 'plume',
  chest: 'muscle',
  colours: { armour: 'stone', skin: 'skinLight', hair: 'hairGrey' },
});

export const consul = legionary({
  unit: 'consul',
  star: 2,
  body: 'general',
  weapon: 'fasces',
  style: 'melee',
  face: 'noble',
  gear: 'laurel',
  chest: 'toga',
  colours: { armour: 'leather', skin: 'skinTan', hair: 'hairGrey' },
});

export const imperator = legionary({
  unit: 'imperator',
  star: 3,
  body: 'general',
  weapon: 'goldgladius',
  style: 'melee',
  face: 'bearded',
  gear: 'crownhelm',
  chest: 'muscle',
  colours: { armour: 'gold', skin: 'skinTan', hair: 'hairDark' },
});

// ---------- the standards ----------

export const legionStandard = plantedStandard('legion_standard', 1);
export const eagleStandard = plantedStandard('eagle_standard', 3);
export const aquilaStandard = plantedStandard('aquila_standard', 2);
