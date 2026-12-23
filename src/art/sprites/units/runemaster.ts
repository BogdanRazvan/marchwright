/** Runemaster (the Frostborn): a deep cowl edged in silver, a raven on his shoulder, rune stones in the air around him, a rune staff. */
import { frostborn } from '../kit/frostborn';

export const runemaster = frostborn({
  unit: 'runemaster',
  body: 'seer',
  weapon: 'runestaff',
  style: 'spell',
  face: 'man',
  beard: 'forked',
  gear: 'cowl',
  chest: 'robe',
  team: 'kilt',
  back: 'cloak',
  trinkets: ['raven', 'stones', 'stole'],
  colours: {
    fur: 'horseGrey',
    armour: 'darkSteel',
    trim: 'steel',
    hair: 'hairBrown',
    headwear: 'hairDark',
    legs: 'stone',
    litEyes: true,
  },
});
