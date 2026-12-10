/** Stalker (elves): black hair tied back, a long pointed ear, a leaf green mask, bark brown leathers and a longbow. */
import { humanoid } from '../kit/humanoid';

export const stalker = humanoid({
  unit: 'stalker',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  bowLength: 38,
  head: `
    ......hhhhh....
    .hh.hhhhhhhhh..
    hhkkhhhhhhhhhh.
    hh.kkkhhhhhhhh.
    hh..klkkkllllll
    .hh..klkllmmll.
    .hh...kkllllolo
    .hh..hfffffffff
    ..h..hfffffffff
    ......gfffffff.
    .......gggff...
  `,
  headAt: [-2, 2],
  colours: {
    armour: 'umber',
    legs: 'sylvan',
    feet: 'umber',
    garb: 'sylvan',
    trim: 'leather',
    skin: 'skinLight',
    hair: 'hairDark',
    headwear: 'sylvan',
    heapHead: 'hairDark',
  },
});
