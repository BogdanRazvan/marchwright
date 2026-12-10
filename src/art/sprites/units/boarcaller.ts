/** Boarcaller (elves): a long auburn braid, a pointed ear, a boar-tusk necklace, a leaf green tunic and a longbow. */
import { humanoid } from '../kit/humanoid';

export const boarcaller = humanoid({
  unit: 'boarcaller',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  bowLength: 38,
  head: `
    ......hhhhh....
    ....hhhhhhhhh..
    ...hhhhhhhhhhh.
    kkhhhhhhhhhhhh.
    .kkkihhkklhllh.
    .hklkkihllllll.
    .hhklkkkllmmll.
    hhi.kkkllllolol
    hhi.hkkllllllll
    hih..kllllll...
    .hi..kkllmml...
    hhi...kkllll...
    hih............
    .hh............
    .zz..N....N....
    .hh..zNzNzN....
    ..h....z.z.....
  `,
  headAt: [-2, 2],
  colours: {
    armour: 'sylvan',
    legs: 'umber',
    feet: 'umber',
    garb: 'sylvan',
    trim: 'linen',
    skin: 'skinLight',
    hair: 'rust',
    heapHead: 'rust',
  },
});
