/** Gravedigger (barrow): a bare skull, a spade over the shoulder, a dirty grave green smock. */
import { humanoid } from '../kit/humanoid';

export const gravedigger = humanoid({
  unit: 'gravedigger',
  build: 'light',
  weapon: 'shovel',
  style: 'spell',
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
    armour: 'umber',
    legs: 'umber',
    feet: 'umber',
    garb: 'grave',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'umber',
    heapHead: 'grave',
  },
});
