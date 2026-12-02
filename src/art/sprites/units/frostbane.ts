/** Frostbane (northmen): a horned helm, white braids and a long beard, an ice blue pelt, a great ice axe. */
import { humanoid } from '../kit/humanoid';

export const frostbane = humanoid({
  unit: 'frostbane',
  build: 'light',
  weapon: 'axe2h',
  back: 'pelt',
  style: 'melee',
  head: `
    e..........e
    ee.eeeeeee.ee
    .eeffffffffe.
    ..gggggggggg.
    hhkllllllllhh
    hhkllmmmmllhh
    hikklllolloih
    hikllllllllih
    hihhhhhhhhhih
    hi.hhhhhhhh.i
    hi..hhhhhh..i
    .i...hhhh...i
    .....hhhh....
  `,
  colours: {
    armour: 'frost',
    legs: 'leather',
    feet: 'leather',
    garb: 'frost',
    trim: 'darkSteel',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'frost',
    heapHead: 'frost',
  },
});
