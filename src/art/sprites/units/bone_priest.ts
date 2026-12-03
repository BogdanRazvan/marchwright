/** Bone Priest (barrow): a tall grave hat, a bone staff, linen rags. */
import { humanoid } from '../kit/humanoid';

export const bonePriest = humanoid({
  unit: 'bone_priest',
  build: 'light',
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
    armour: 'linen',
    legs: 'linen',
    feet: 'umber',
    garb: 'cloth',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'grave',
    heapHead: 'grave',
  },
});
