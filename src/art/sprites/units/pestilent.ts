/** Pestilent (barrow): a hood, flasks from the hand, moss rags over umber. */
import { humanoid } from '../kit/humanoid';

export const pestilent = humanoid({
  unit: 'pestilent',
  build: 'light',
  weapon: 'none',
  style: 'spell',
  head: `
    ...eeeeee...
    ..effffffe..
    .efffffffffe
    .ekloolloke.
    .eklllllllke
    .ekllmmllke.
    ..eklmlmlke.
    ...eekkkee..
  `,
  colours: {
    armour: 'moss',
    legs: 'umber',
    feet: 'umber',
    garb: 'moss',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'umber',
    heapHead: 'grave',
  },
});
