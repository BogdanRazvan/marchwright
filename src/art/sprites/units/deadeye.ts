/** Deadeye (barrow): a bare skull with green fire in its sockets, a bow, a tattered cape. */
import { humanoid } from '../kit/humanoid';

export const deadeye = humanoid({
  unit: 'deadeye',
  build: 'light',
  weapon: 'bow',
  back: 'cape',
  style: 'shoot',
  head: `
    ...kkkkkk...
    ..kllllllk..
    .kllllllllk.
    .klggllggl.k
    .klggllggll.
    .kllllllllk.
    ..kllmmllk..
    ..klmlmlmk..
    ...kkkkkk...
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'darkSteel',
    feet: 'umber',
    garb: 'grave',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'darkSteel',
    heapHead: 'grave',
  },
});
