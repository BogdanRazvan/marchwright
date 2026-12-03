/** Shambler (barrow): a bare skull, a rusted spear, leather rags. */
import { humanoid } from '../kit/humanoid';

export const shambler = humanoid({
  unit: 'shambler',
  build: 'light',
  weapon: 'spear',
  style: 'melee',
  head: `
    ...kkkkkk...
    ..kllllllk..
    .kllllllllk.
    .kloollool.k
    .kloollooll.
    .kllllllllk.
    ..kllmmllk..
    ..klmlmlmk..
    ...kkkkkk...
  `,
  colours: {
    armour: 'stone',
    legs: 'umber',
    feet: 'umber',
    garb: 'leather',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'stone',
    heapHead: 'grave',
  },
});
