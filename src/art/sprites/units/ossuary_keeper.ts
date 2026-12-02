/** Ossuary Keeper (barrow): a gilded crowned skull, a staff, a cloak of shrouds. */
import { humanoid } from '../kit/humanoid';

export const ossuaryKeeper = humanoid({
  unit: 'ossuary_keeper',
  build: 'light',
  weapon: 'shovel',
  back: 'cape',
  style: 'spell',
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
    armour: 'linen',
    legs: 'linen',
    feet: 'umber',
    garb: 'grave',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'gold',
    heapHead: 'grave',
  },
});
