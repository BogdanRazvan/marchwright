/** Necromancer (barrow): a pointed leather hat, a staff, a brown robe. */
import { humanoid } from '../kit/humanoid';

export const necromancer = humanoid({
  unit: 'necromancer',
  build: 'robe',
  weapon: 'staff',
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
    armour: 'leather',
    legs: 'leather',
    feet: 'umber',
    garb: 'leather',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'leather',
    heapHead: 'grave',
  },
});
