/** Shade (barrow): a grave hood, a ghostly sword, frost pale rags. */
import { humanoid } from '../kit/humanoid';

export const shade = humanoid({
  unit: 'shade',
  build: 'light',
  weapon: 'sword',
  style: 'melee',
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
    armour: 'frost',
    legs: 'frost',
    feet: 'umber',
    garb: 'frost',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'grave',
    heapHead: 'grave',
  },
});
