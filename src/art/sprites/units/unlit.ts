/**
 * The Unlit (specs 0129 and 0160): six lines, a body to each, drawn by `snufffolk()`. Ash, soot and indigo dusk, and a candle at the
 * shoulder. The light goes out with each star.
 */
import { snufffolk } from '../kit/snufffolk';

// ---------- the Sootling's line: up the chimney ----------

export const sootling = snufffolk({
  unit: 'sootling',
  star: 1,
  body: 'soot',
  weapon: 'sweepbrush',
  face: 'smudged',
  gear: 'flatcap',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const ashling = snufffolk({
  unit: 'ashling',
  star: 2,
  body: 'soot',
  weapon: 'ashknife',
  face: 'ashen',
  gear: 'ashhood',
  skin: 'skinLight',
  hair: 'hairGrey',
});

export const emberShade = snufffolk({
  unit: 'ember_shade',
  star: 3,
  body: 'soot',
  weapon: 'cinderblade',
  face: 'cinder',
  gear: 'smokehair',
  skin: 'skinDark',
  hair: 'hairDark',
});

// ---------- the Candle Thief's line: one light at a time ----------

export const candleThief = snufffolk({
  unit: 'candle_thief',
  star: 1,
  body: 'thief',
  weapon: 'bow',
  face: 'domino',
  gear: 'kerchief',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const lampThief = snufffolk({
  unit: 'lamp_thief',
  star: 2,
  body: 'thief',
  weapon: 'bow',
  face: 'grinning',
  gear: 'stovepipe',
  skin: 'skinDark',
  hair: 'hairDark',
});

export const lanternbane = snufffolk({
  unit: 'lanternbane',
  star: 3,
  body: 'thief',
  weapon: 'bow',
  face: 'gaunt',
  gear: 'lamphat',
  skin: 'skinLight',
  hair: 'hairGrey',
});

// ---------- the Lantern Eater's line: still hungry ----------

export const lanternEater = snufffolk({
  unit: 'lantern_eater',
  star: 1,
  body: 'maw',
  weapon: 'lampfork',
  face: 'glutton',
  gear: 'potlid',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const glareEater = snufffolk({
  unit: 'glare_eater',
  star: 2,
  body: 'maw',
  weapon: 'glareladle',
  face: 'grille',
  gear: 'spikelid',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const umbralWarden = snufffolk({
  unit: 'umbral_warden',
  star: 3,
  body: 'maw',
  weapon: 'gulletclaw',
  face: 'none',
  gear: 'bald',
  skin: 'skinLight',
  hair: 'hairDark',
});

// ---------- the Pale Cutthroat's line: never seen the sun ----------

export const paleCutthroat = snufffolk({
  unit: 'pale_cutthroat',
  star: 1,
  body: 'pale',
  weapon: 'cutrazor',
  face: 'pallid',
  gear: 'highcollar',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const paleStalker = snufffolk({
  unit: 'pale_stalker',
  star: 2,
  body: 'pale',
  weapon: 'paleknife',
  face: 'crawler',
  gear: 'bald',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const pallidExecutioner = snufffolk({
  unit: 'pallid_executioner',
  star: 3,
  body: 'pale',
  weapon: 'guillotine',
  face: 'blank',
  gear: 'blackhood',
  skin: 'skinLight',
  hair: 'hairDark',
});

// ---------- Vesper's line: evening ----------

export const vesper = snufffolk({
  unit: 'vesper',
  star: 1,
  body: 'dusk',
  weapon: 'snuffpole',
  face: 'veiled',
  gear: 'longveil',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const vespera = snufffolk({
  unit: 'vespera',
  star: 2,
  body: 'dusk',
  weapon: 'duskbranch',
  face: 'dusky',
  gear: 'candlecrown',
  skin: 'skinDark',
  hair: 'hairDark',
});

export const motherOfEmbers = snufffolk({
  unit: 'mother_of_embers',
  star: 3,
  body: 'dusk',
  weapon: 'emberpoker',
  face: 'mother',
  gear: 'coalhair',
  skin: 'skinDark',
  hair: 'hairGrey',
});

// ---------- the Warden of Ashes' line: last one out ----------

export const wardenOfAshes = snufffolk({
  unit: 'warden_of_ashes',
  star: 1,
  body: 'ashen',
  weapon: 'doutersword',
  face: 'slit',
  gear: 'snuffer',
  skin: 'skinLight',
  hair: 'hairGrey',
});

export const ashSovereign = snufffolk({
  unit: 'ash_sovereign',
  star: 2,
  body: 'ashen',
  weapon: 'cinderkeen',
  face: 'charred',
  gear: 'burntcrown',
  skin: 'skinLight',
  hair: 'hairGrey',
});

export const theLongDark = snufffolk({
  unit: 'the_long_dark',
  star: 3,
  body: 'ashen',
  weapon: 'lastnight',
  face: 'dark',
  gear: 'deadcandles',
  skin: 'skinLight',
  hair: 'hairGrey',
});
