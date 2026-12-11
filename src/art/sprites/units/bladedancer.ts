/** Bladedancer (elves): long silver hair under a leaf green circlet, a pointed ear, leaf green leathers, two swords. */
import { humanoid } from '../kit/humanoid';

export const bladedancer = humanoid({
  unit: 'bladedancer',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  style: 'melee',
  head: `
    ......hhhhh....
    ....hhhhhhhhh..
    ...hhhhhhhhhhi.
    kkheeeeeeeeeef.
    .kkkiihklllhll.
    hhklkkihllllll.
    hhhklkkkllmmll.
    hhhikkkllllolol
    hhhihkkllllllll
    hhhi.kllllll...
    .hhi.kkllmml...
    hhhi...kkllll..
    .hhi...........
    hhi............
    .hhi...........
    ..h............
  `,
  headAt: [-2, 2],
  colours: {
    armour: 'sylvan',
    legs: 'sylvan',
    feet: 'leather',
    garb: 'linen',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'sylvan',
    heapHead: 'hairGrey',
  },
});
