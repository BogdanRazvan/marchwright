/** Swiftbow (elves): pale hair under a leaf green circlet, a long pointed ear, leaf green leathers, a light bow. */
import { humanoid } from '../kit/humanoid';

export const swiftbow = humanoid({
  unit: 'swiftbow',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  head: `
    ......hhhhh....
    ....hhhhhhhhh..
    kk.hhhhhhhhhhh.
    .kkkheeeeeeeee.
    ..klkkikllllll.
    ...klkkllmmll..
    ....kkkllllolol
    ....hkkllllllll
    ...hhikllllll..
    ...hhikllmml...
    ...hhi.kllll...
    ...hhi.........
    ...hi..........
  `,
  headAt: [-2, 0],
  colours: {
    armour: 'sylvan',
    legs: 'umber',
    feet: 'leather',
    garb: 'sylvan',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairBlond',
    headwear: 'sylvan',
    heapHead: 'hairBlond',
  },
});
