/**
 * The Grand Carnival (specs 0119 and 0151): six acts, a body to each, drawn by `carnival()`, and the tamer's
 * animals. Props at one star, gold at two; by three the whole show has come with them.
 */
import { carnival } from '../kit/carnival';
import { dancingBear, performingLion } from '../kit/carnivalBeasts';

// ---------- the Juggler's line: knives in the air ----------

export const juggler = carnival({
  unit: 'juggler',
  star: 1,
  body: 'clown',
  weapon: 'throwknife',
  style: 'throw',
  face: 'clown',
  gear: 'jester',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const knifeJuggler = carnival({
  unit: 'knife_juggler',
  star: 2,
  body: 'clown',
  weapon: 'stageknife',
  style: 'throw',
  face: 'grin',
  gear: 'threepoint',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const masterOfBlades = carnival({
  unit: 'master_of_blades',
  star: 3,
  body: 'clown',
  weapon: 'blazeknife',
  style: 'throw',
  face: 'domino',
  gear: 'blazecap',
  skin: 'skinLight',
  hair: 'hairDark',
});

// ---------- the Strongman's line: iron ----------

export const strongman = carnival({
  unit: 'strongman',
  star: 1,
  body: 'strong',
  weapon: 'dumbbell',
  style: 'melee',
  face: 'curls',
  gear: 'bald',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const ironStrongman = carnival({
  unit: 'iron_strongman',
  star: 2,
  body: 'strong',
  weapon: 'barbell',
  style: 'melee',
  face: 'scar',
  gear: 'headband',
  skin: 'skinDark',
  hair: 'hairDark',
});

export const titanOfTheRing = carnival({
  unit: 'titan_of_the_ring',
  star: 3,
  body: 'strong',
  weapon: 'goldbell',
  style: 'melee',
  face: 'champion',
  gear: 'laurel',
  skin: 'skinTan',
  hair: 'rust',
});

// ---------- the Acrobat's line: off the ground ----------

export const acrobat = carnival({
  unit: 'acrobat',
  star: 1,
  body: 'flyer',
  weapon: 'foil',
  offhand: 'hoop',
  style: 'melee',
  face: 'belle',
  gear: 'bun',
  skin: 'skinTan',
  hair: 'hairBlond',
});

export const trapezeArtist = carnival({
  unit: 'trapeze_artist',
  star: 2,
  body: 'flyer',
  weapon: 'foil',
  style: 'melee',
  face: 'painted',
  gear: 'plume',
  skin: 'skinLight',
  hair: 'rust',
});

export const flyingStar = carnival({
  unit: 'flying_star',
  star: 3,
  body: 'flyer',
  weapon: 'starfoil',
  offhand: 'starfoil',
  style: 'melee',
  face: 'comet',
  gear: 'comethair',
  skin: 'skinDark',
  hair: 'hairGrey',
});

// ---------- the Fire Eater's line: fire ----------

export const fireEater = carnival({
  unit: 'fire_eater',
  star: 1,
  body: 'fire',
  weapon: 'torch',
  style: 'spell',
  face: 'stubble',
  gear: 'wildhair',
  skin: 'skinTan',
  hair: 'rust',
});

export const flamebreather = carnival({
  unit: 'flamebreather',
  star: 2,
  body: 'fire',
  weapon: 'cagetorch',
  offhand: 'cagetorch',
  style: 'spell',
  face: 'sooty',
  gear: 'crest',
  skin: 'skinDark',
  hair: 'hairDark',
});

export const infernoShowman = carnival({
  unit: 'inferno_showman',
  star: 3,
  body: 'fire',
  weapon: 'firestaff',
  style: 'spell',
  face: 'ember',
  gear: 'flamecrown',
  skin: 'skinTan',
  hair: 'rust',
});

// ---------- the Lion Tamer's line: the whip ----------

export const lionTamer = carnival({
  unit: 'lion_tamer',
  star: 1,
  body: 'tamer',
  weapon: 'whip',
  offhand: 'stool',
  style: 'spell',
  face: 'waxed',
  gear: 'pith',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const beastTamer = carnival({
  unit: 'beast_tamer',
  star: 2,
  body: 'tamer',
  weapon: 'goldwhip',
  offhand: 'firehoop',
  style: 'spell',
  face: 'bushy',
  gear: 'braidhat',
  skin: 'skinDark',
  hair: 'hairDark',
});

export const masterOfBeasts = carnival({
  unit: 'master_of_beasts',
  star: 3,
  body: 'tamer',
  weapon: 'lightwhip',
  style: 'spell',
  face: 'leonine',
  gear: 'mane',
  skin: 'skinTan',
  hair: 'hairBlond',
});

// ---------- the Ringmaster's line: the stage ----------

export const ringmaster = carnival({
  unit: 'ringmaster',
  star: 1,
  body: 'master',
  weapon: 'cane',
  style: 'spell',
  face: 'dandy',
  gear: 'topper',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const grandRingmaster = carnival({
  unit: 'grand_ringmaster',
  star: 2,
  body: 'master',
  weapon: 'starcane',
  offhand: 'cards',
  style: 'spell',
  face: 'goatee',
  gear: 'rosetopper',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const masterOfCeremonies = carnival({
  unit: 'master_of_ceremonies',
  star: 3,
  body: 'master',
  weapon: 'showcane',
  offhand: 'cards',
  style: 'spell',
  face: 'emcee',
  gear: 'grandhat',
  skin: 'skinLight',
  hair: 'hairGrey',
});

// ---------- the animals ----------

export const circusLion = performingLion('circus_lion', 'hairBlond', 'hairBrown', false);
export const greatLion = performingLion('great_lion', 'camel', 'hairDark', true);
export const circusBear = dancingBear('circus_bear');
