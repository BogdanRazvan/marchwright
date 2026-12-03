/** Charnel Pontiff (barrow): a gilded mitre, a staff and book, a gold robe. */
import { humanoid } from '../kit/humanoid';

export const charnelPontiff = humanoid({
  unit: 'charnel_pontiff',
  build: 'robe',
  weapon: 'staff',
  offhand: 'book',
  back: 'cape',
  style: 'spell',
  head: `
    ...n.nn.n...
    ...nffffn...
    ...efgffe...
    ..kllllllk..
    .kloollooll.
    .kllllllllk.
    ..kllmmllk..
    ..klmlmlmk..
    ...kkkkkk...
  `,
  colours: {
    armour: 'grave',
    legs: 'grave',
    feet: 'umber',
    garb: 'gold',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'gold',
    heapHead: 'grave',
  },
});
