/** Keening Queen (barrow): a gilded crown over a hood, a greatsword, a cape. */
import { humanoid } from '../kit/humanoid';

export const keeningQueen = humanoid({
  unit: 'keening_queen',
  build: 'light',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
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
    armour: 'grave',
    legs: 'linen',
    feet: 'umber',
    garb: 'linen',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'gold',
    heapHead: 'grave',
  },
});
