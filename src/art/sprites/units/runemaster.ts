/** Runemaster (northmen): a grey hood, frost-lit eyes and a forked brown beard, a slate robe under a grey pelt, a rune staff. */
import { humanoid } from '../kit/humanoid';

export const runemaster = humanoid({
  unit: 'runemaster',
  build: 'robe',
  weapon: 'staff',
  back: 'pelt',
  style: 'spell',
  head: `
    ....eeeeee...
    ..eeffffffg..
    .efffffffffg.
    .effkkkkkkfg.
    effkllllllkg.
    efkllKKmKKl..
    efkklllolloll
    efkllllllllll
    effhhhhhhhhl.
    .ffhhhhhhhhh.
    ..fhhh.hhhh..
    ...hh...hh...
    ...h.....h...
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'darkSteel',
    feet: 'leather',
    // A grey wolf pelt.
    garb: 'stone',
    trim: 'steel',
    skin: 'skinLight',
    hair: 'hairBrown',
    headwear: 'hairDark',
    eyes: 'frost',
    heapHead: 'hairDark',
  },
});
