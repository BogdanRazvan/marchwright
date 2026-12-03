/** Dread Knight (barrow): a crowned helm, a greatsword, a cape over grave plate. */
import { humanoid } from '../kit/humanoid';

export const dreadKnight = humanoid({
  unit: 'dread_knight',
  build: 'plate',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: `
    .n..n..n..n.
    .nnnnnnnnnn.
    .efffffffffg
    .ggggggggggg
    .kloollooll.
    .kllllllllk.
    ..kllmmllk..
    ..klmlmlmk..
    ...kkkkkk...
  `,
  colours: {
    armour: 'grave',
    legs: 'night',
    feet: 'umber',
    garb: 'darkSteel',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'gold',
    heapHead: 'grave',
  },
});
