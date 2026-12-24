/**
 * The Sun Sultanate (specs 0114 and 0147): six lines and three djinn, a body to each line, drawn by `sultan()`.
 * A first star wears the desert's cloth, a second its gold, and a third commands it.
 */
import { sultan } from '../kit/sultan';

// ---------- the Camel Archer's line ----------

export const camelArcher = sultan({
  unit: 'camel_archer',
  star: 1,
  body: 'rider',
  weapon: 'bow',
  style: 'shoot',
  face: 'man',
  beard: 'short',
  gear: 'turban',
  camel: 'blanket',
  trinkets: ['quiver'],
  colours: { garb: 'sand', legs: 'linen', headwear: 'turquoise', coat: 'camel' },
});

export const duneRider = sultan({
  unit: 'dune_rider',
  star: 2,
  body: 'rider',
  weapon: 'bow',
  style: 'shoot',
  face: 'man',
  beard: 'fork',
  gear: 'keffiyeh',
  camel: 'caravan',
  cape: true,
  trinkets: ['quiver'],
  colours: { garb: 'turquoise', legs: 'sand', headwear: 'linen', coat: 'umber' },
});

export const horseLord = sultan({
  unit: 'horse_lord',
  star: 3,
  body: 'rider',
  weapon: 'bow',
  style: 'shoot',
  face: 'man',
  beard: 'long',
  gear: 'plumedhelm',
  camel: 'royal',
  cape: true,
  trinkets: ['standard'],
  colours: { garb: 'gold', legs: 'turquoise', headwear: 'turquoise', coat: 'linen' },
});

// ---------- the Dune Runner's line ----------

export const duneRunner = sultan({
  unit: 'dune_runner',
  star: 1,
  body: 'runner',
  weapon: 'scimitar',
  style: 'melee',
  face: 'veil',
  gear: 'hood',
  colours: { garb: 'camel', legs: 'umber', headwear: 'sand' },
});

export const duneStalker = sultan({
  unit: 'dune_stalker',
  star: 2,
  body: 'runner',
  weapon: 'shamshir',
  style: 'melee',
  face: 'veil',
  gear: 'tagelmust',
  trinkets: ['twin'],
  colours: { garb: 'umber', legs: 'sand', headwear: 'turquoise' },
});

export const sandWraith = sultan({
  unit: 'sand_wraith',
  star: 3,
  body: 'runner',
  weapon: 'sandblade',
  style: 'melee',
  face: 'void',
  gear: 'cowl',
  trinkets: ['twin', 'storm'],
  colours: { garb: 'sand', headwear: 'sand' },
});

// ---------- the Sand Warden's line ----------

export const sandWarden = sultan({
  unit: 'sand_warden',
  star: 1,
  body: 'warden',
  weapon: 'cleaver',
  style: 'melee',
  face: 'man',
  beard: 'curled',
  gear: 'smallwrap',
  bulk: 1,
  colours: { garb: 'sand', skin: 'skinDark', headwear: 'turquoise' },
});

export const duneWarden = sultan({
  unit: 'dune_warden',
  star: 2,
  body: 'warden',
  weapon: 'khopesh',
  style: 'melee',
  face: 'man',
  beard: 'round',
  gear: 'spikehelm',
  bulk: 1.4,
  cape: true,
  colours: { garb: 'sand', skin: 'skinDark', headwear: 'turquoise' },
});

export const sandstormLord = sultan({
  unit: 'sandstorm_lord',
  star: 3,
  body: 'warden',
  weapon: 'stormglaive',
  style: 'melee',
  face: 'lion',
  bulk: 2.4,
  cape: true,
  trinkets: ['storm'],
  colours: { garb: 'sand', skin: 'skinDark', armour: 'umber' },
});

// ---------- the Sun Priestess's line ----------

export const sunPriestess = sultan({
  unit: 'sun_priestess',
  star: 1,
  body: 'priestess',
  weapon: 'sunstaff',
  style: 'spell',
  face: 'woman',
  gear: 'bob',
  colours: { garb: 'sand', skin: 'skinDark' },
});

export const solarOracle = sultan({
  unit: 'solar_oracle',
  star: 2,
  body: 'priestess',
  weapon: 'raystaff',
  style: 'spell',
  face: 'chains',
  gear: 'braids',
  cape: true,
  colours: { garb: 'turquoise', skin: 'skinDark' },
});

export const highPriestess = sultan({
  unit: 'high_priestess',
  star: 3,
  body: 'priestess',
  weapon: 'noonstaff',
  style: 'spell',
  face: 'woman',
  gear: 'suncrown',
  cape: true,
  colours: { garb: 'linen', skin: 'skinDark' },
});

// ---------- the Djinn Binder's line ----------

export const djinnBinder = sultan({
  unit: 'djinn_binder',
  star: 1,
  body: 'binder',
  weapon: 'lamp',
  style: 'spell',
  face: 'man',
  beard: 'goatee',
  gear: 'fez',
  bulk: 0.6,
  trinkets: ['wares'],
  colours: { garb: 'sand', legs: 'umber', headwear: 'plum' },
});

export const lampKeeper = sultan({
  unit: 'lamp_keeper',
  star: 2,
  body: 'binder',
  weapon: 'lamp',
  style: 'spell',
  face: 'man',
  beard: 'sage',
  gear: 'featherturban',
  trinkets: ['helper', 'lanterns'],
  colours: { garb: 'plum', legs: 'linen', hair: 'hairGrey', headwear: 'sand' },
});

export const masterOfDjinn = sultan({
  unit: 'master_of_djinn',
  star: 3,
  body: 'binder',
  weapon: 'lamp',
  style: 'spell',
  face: 'glow',
  beard: 'sharp',
  gear: 'circlet',
  trinkets: ['court'],
  colours: { garb: 'linen', legs: 'sand' },
});

// ---------- the Grand Vizier's line ----------

export const grandVizier = sultan({
  unit: 'grand_vizier',
  star: 1,
  body: 'vizier',
  weapon: 'cobrastaff',
  style: 'spell',
  face: 'man',
  beard: 'hooked',
  gear: 'onion',
  cape: true,
  colours: { garb: 'plum', headwear: 'sand', light: 'magic' },
});

export const shadowVizier = sultan({
  unit: 'shadow_vizier',
  star: 2,
  body: 'vizier',
  weapon: 'eyestaff',
  style: 'spell',
  face: 'glow',
  beard: 'sharp',
  gear: 'serpent',
  trinkets: ['shadow'],
  colours: { garb: 'umber', headwear: 'plum', light: 'magic' },
});

export const vizierOfNight = sultan({
  unit: 'vizier_of_night',
  star: 3,
  body: 'vizier',
  weapon: 'moonstaff',
  style: 'spell',
  face: 'moon',
  gear: 'moonhorns',
  trinkets: ['nightfall'],
  colours: { garb: 'plum', light: 'magic' },
});

// ---------- the djinn ----------

export const djinn = sultan({
  unit: 'djinn',
  star: 1,
  body: 'djinn',
  weapon: 'hand',
  style: 'melee',
  face: 'glow',
  colours: { garb: 'turquoise' },
});

export const lampDjinn = sultan({
  unit: 'lamp_djinn',
  star: 2,
  body: 'djinn',
  weapon: 'hand',
  style: 'melee',
  face: 'glow',
  colours: { garb: 'turquoise' },
});

export const grandDjinn = sultan({
  unit: 'grand_djinn',
  star: 3,
  body: 'djinn',
  weapon: 'hand',
  style: 'melee',
  face: 'glow',
  colours: { garb: 'turquoise' },
});
