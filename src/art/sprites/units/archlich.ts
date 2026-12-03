/** Archlich (barrow): a crowned violet hat, a staff and book, a cape over violet plate. */
import { humanoid } from '../kit/humanoid';

export const archlich = humanoid({
  unit: 'archlich',
  build: 'plate',
  weapon: 'staff',
  offhand: 'book',
  back: 'cape',
  style: 'spell',
  head: `
    ...n.ee.n...
    ..nnefffgnn.
    ..effffffgg.
    .gggggggggg.
    .kloollooll.
    .kllllllllk.
    ..kllmmllk..
    ..klmlmlmk..
    ...kkkkkk...
  `,
  colours: {
    armour: 'trimMages',
    legs: 'night',
    feet: 'umber',
    garb: 'magic',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'gold',
    heapHead: 'grave',
  },
});
