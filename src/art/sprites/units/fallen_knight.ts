/** Fallen Knight (barrow): a rusted helm, a greatsword, umber plate. */
import { humanoid } from '../kit/humanoid';

export const fallenKnight = humanoid({
  unit: 'fallen_knight',
  build: 'plate',
  weapon: 'gsword',
  style: 'melee',
  head: `
    ...eeeeee...
    ..effffffg..
    .efffffffffg
    .ggggggggggg
    .kloollooll.
    .kllllllllk.
    ..kllmmllk..
    ..klmlmlmk..
    ...kkkkkk...
  `,
  colours: {
    armour: 'umber',
    legs: 'umber',
    feet: 'umber',
    garb: 'stone',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'umber',
    heapHead: 'grave',
  },
});
