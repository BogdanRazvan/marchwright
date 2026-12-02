/** Wight Lord (barrow): a gilded crown on a skull, a rusted sword, a long grave cloak over old mail. */
import { humanoid } from '../kit/humanoid';

export const wightLord = humanoid({
  unit: 'wight_lord',
  build: 'plate',
  weapon: 'sword',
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
    armour: 'grave',
    legs: 'grave',
    feet: 'umber',
    garb: 'grave',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'gold',
    heapHead: 'grave',
  },
});
