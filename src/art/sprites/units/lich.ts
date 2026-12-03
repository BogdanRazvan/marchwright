/** Lich (barrow): a violet hat, a staff, a violet robe and cape. */
import { humanoid } from '../kit/humanoid';

export const lich = humanoid({
  unit: 'lich',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: `
    ....eeff....
    ...efffg....
    ..effffgg...
    .gggggggggg.
    .kloollooll.
    .kllllllllk.
    ..kllmmllk..
    ..klmlmlmk..
    ...kkkkkk...
  `,
  colours: {
    armour: 'trimMages',
    legs: 'trimMages',
    feet: 'umber',
    garb: 'trimMages',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'trimMages',
    heapHead: 'grave',
  },
});
