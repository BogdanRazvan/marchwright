/** Banshee (barrow): a pale hood, a sword, a cape of violet mist. */
import { humanoid } from '../kit/humanoid';

export const banshee = humanoid({
  unit: 'banshee',
  build: 'light',
  weapon: 'sword',
  back: 'cape',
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
    armour: 'linen',
    legs: 'linen',
    feet: 'umber',
    garb: 'magic',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'linen',
    heapHead: 'grave',
  },
});
