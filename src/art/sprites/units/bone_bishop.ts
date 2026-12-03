/** Bone Bishop (barrow): a mitre, a spell cast from the bare hand, a cape. */
import { humanoid } from '../kit/humanoid';

export const boneBishop = humanoid({
  unit: 'bone_bishop',
  build: 'light',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: `
    ....eeee....
    ...effffe...
    ...efgffe...
    ..kllllllk..
    .kloollooll.
    .kllllllllk.
    ..kllmmllk..
    ..klmlmlmk..
    ...kkkkkk...
  `,
  colours: {
    armour: 'cloth',
    legs: 'cloth',
    feet: 'umber',
    garb: 'linen',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'linen',
    heapHead: 'grave',
  },
});
