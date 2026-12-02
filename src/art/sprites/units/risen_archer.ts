/** Risen Archer (barrow): a bare skull and a bow, a scrap of grave green shroud. */
import { humanoid } from '../kit/humanoid';

export const risenArcher = humanoid({
  unit: 'risen_archer',
  build: 'robe',
  weapon: 'bow',
  style: 'shoot',
  head: `
    ...eeeeee...
    ..effffffg..
    .efffffffffg
    .ggggggggggg
    .kloollooll.
    .kllllllllk.
    ..kllmmllk..
    ..klmlmlmk..
    ...kkkkkk...
  `,
  colours: {
    armour: 'stone',
    legs: 'stone',
    feet: 'umber',
    garb: 'grave',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'darkSteel',
    heapHead: 'grave',
  },
});
