/** Rune Carver (northmen): a shaved head and fair goatee, a stone-grey robe under a fur pelt, a rune staff. */
import { humanoid } from '../kit/humanoid';

export const runeCarver = humanoid({
  unit: 'rune_carver',
  build: 'robe',
  weapon: 'staff',
  back: 'pelt',
  style: 'spell',
  head: `
    ....kkkkkk...
    ..kkkkkkkkl..
    .kkllllllllk.
    .klllllllllk.
    kkllmmmmllll.
    kklllllollll.
    kklllllllllll
    .kllllllllll.
    ..lllhhhhll..
    ...llhhhhl...
    .....hhh.....
    ......h......
  `,
  colours: {
    armour: 'stone',
    legs: 'stone',
    feet: 'leather',
    // A brown fur pelt.
    garb: 'umber',
    trim: 'darkSteel',
    skin: 'skinLight',
    hair: 'hairBlond',
    heapHead: 'hairBlond',
  },
});
