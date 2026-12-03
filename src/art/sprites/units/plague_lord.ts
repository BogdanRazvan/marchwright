/** Plague Lord (barrow): a gilded crown over a hood, flasks from the hand, leather plate and a cape. */
import { humanoid } from '../kit/humanoid';

export const plagueLord = humanoid({
  unit: 'plague_lord',
  build: 'plate',
  weapon: 'none',
  back: 'cape',
  style: 'spell',
  head: `
    .n..n..n..n.
    .nnnnnnnnnn.
    .efffffffffe
    .ekloolloke.
    .eklllllllke
    .ekllmmllke.
    ..eklmlmlke.
    ...eekkkee..
  `,
  colours: {
    armour: 'leather',
    legs: 'umber',
    feet: 'umber',
    garb: 'wood',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'gold',
    heapHead: 'grave',
  },
});
