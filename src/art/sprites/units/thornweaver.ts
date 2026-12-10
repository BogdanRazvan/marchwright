/** Thornweaver (elves): dark hair under a wreath of leaves, a long pointed ear, a leaf green robe with bark brown sleeves and a staff. */
import { humanoid } from '../kit/humanoid';

export const thornweaver = humanoid({
  unit: 'thornweaver',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: `
    .....e...e..e..
    ....feefeefee..
    kk.hfffffffffe.
    .kkkhhhhhhhhhh.
    ..klkkikllllll.
    ...klkkllmmll..
    ....kkkllllolol
    ....hkkllllllll
    ...hhikllllll..
    ...hhikllmml...
    ...hhi.kllll...
    ...ihi.........
    ...hh..........
    ....i..........
  `,
  headAt: [-2, 0],
  colours: {
    armour: 'umber',
    legs: 'umber',
    feet: 'leather',
    garb: 'sylvan',
    trim: 'sylvan',
    skin: 'skinTan',
    hair: 'hairBrown',
    headwear: 'sylvan',
    heapHead: 'hairBrown',
  },
});
