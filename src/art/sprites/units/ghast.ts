/** Ghast (barrow): a gilded crown on a skull, a spear, a bone white cape over stone grey plate. */
import { humanoid } from '../kit/humanoid';

export const ghast = humanoid({
  unit: 'ghast',
  build: 'plate',
  weapon: 'spear',
  back: 'cape',
  style: 'melee',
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
    legs: 'moss',
    feet: 'umber',
    garb: 'linen',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'gold',
    heapHead: 'grave',
  },
});
