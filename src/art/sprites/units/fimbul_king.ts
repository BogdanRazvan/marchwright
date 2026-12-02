/** Fimbul King (northmen): a crown of ice on wild white hair, a braided frost beard to his belt, an ice blue mantle, the winter staff. */
import { humanoid } from '../kit/humanoid';

export const fimbulKing = humanoid({
  unit: 'fimbul_king',
  build: 'robe',
  weapon: 'staff',
  back: 'pelt',
  style: 'spell',
  head: `
    n..n.n.n..n.
    nn.nnnnnnn.n
    .nnnnnnnnnn.
    hhhhhhhhhhhh
    hhkllllllkhh
    hhkllmmmmlhh
    hhkllolloolh
    hhhhhhhhhhhh
    hihhhhhhhhih
    hi.hhhhhhh.i
    hi..hhhhh..i
    .i..hhhhh..i
    ....hhhhh...
    .....hhh....
  `,
  colours: {
    armour: 'frost',
    legs: 'leather',
    feet: 'leather',
    garb: 'frost',
    trim: 'frost',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'frost',
    heapHead: 'frost',
  },
});
