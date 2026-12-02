/** Barrow Wight (barrow): a helmed skull, a rusted sword, a grave green shroud over rusted mail. */
import { humanoid } from '../kit/humanoid';

export const barrowWight = humanoid({
  unit: 'barrow_wight',
  build: 'light',
  weapon: 'sword',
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
    armour: 'darkSteel',
    legs: 'darkSteel',
    feet: 'umber',
    garb: 'grave',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'darkSteel',
    heapHead: 'grave',
  },
});
