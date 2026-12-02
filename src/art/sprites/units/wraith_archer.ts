/** Wraith Archer (barrow): a gilded crown on a skull, a long war bow, a shroud cape. */
import { humanoid } from '../kit/humanoid';

export const wraithArcher = humanoid({
  unit: 'wraith_archer',
  build: 'light',
  weapon: 'bow',
  back: 'cape',
  style: 'shoot',
  bowLength: 38,
  head: `
    .n..n..n..n.
    .nnnnnnnnnn.
    .kllllllllk.
    .kloollooll.
    .kllllllllk.
    ..kllmmllk..
    ..klmlmlmk..
    ...kkkkkk...
  `,
  colours: {
    armour: 'stone',
    legs: 'stone',
    feet: 'umber',
    garb: 'grave',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'gold',
    heapHead: 'grave',
  },
});
