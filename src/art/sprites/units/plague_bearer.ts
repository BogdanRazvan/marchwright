/** Plague Bearer (barrow): a hood, flasks thrown from the hand, a brown robe. */
import { humanoid } from '../kit/humanoid';

export const plagueBearer = humanoid({
  unit: 'plague_bearer',
  build: 'robe',
  weapon: 'hand',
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
    legs: 'moss',
    feet: 'umber',
    garb: 'wood',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'moss',
    heapHead: 'grave',
  },
});
