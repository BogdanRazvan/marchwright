/** Ice Priest (northmen): long grey hair and a long frosted beard, a pale robe under a white fox pelt, a staff of frozen wood. */
import { humanoid } from '../kit/humanoid';

export const icePriest = humanoid({
  unit: 'ice_priest',
  build: 'robe',
  weapon: 'staff',
  back: 'pelt',
  style: 'spell',
  head: `
    ...hhhhhh...
    ..hhhhhhhhh.
    .hhkkkkkkhhh
    .hkllllllkhh
    hhkllmmmmlhh
    hhkllolloolh
    hhkllllllllh
    hihhhhhhhhih
    hi.hhhhhhh.i
    hi.hhhhhhh.i
    .i..hhhhh..i
    ....hhhhh...
    .....hhh....
  `,
  colours: {
    armour: 'frost',
    legs: 'leather',
    feet: 'leather',
    garb: 'white',
    trim: 'frost',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'frost',
    heapHead: 'white',
  },
});
