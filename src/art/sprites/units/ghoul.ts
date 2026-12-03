/** Ghoul (barrow): a bare skull, a spear, bone white plate over umber rags. */
import { humanoid } from '../kit/humanoid';

export const ghoul = humanoid({
  unit: 'ghoul',
  build: 'plate',
  weapon: 'spear',
  style: 'melee',
  head: `
    ...kkkkkk...
    ..kllllllk..
    .kllllllllk.
    .kloollool.k
    .kloollooll.
    .kllllllllk.
    ..kllmmllk..
    ..klmlmlmk..
    ...kkkkkk...
  `,
  colours: {
    armour: 'linen',
    legs: 'umber',
    feet: 'umber',
    garb: 'umber',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'linen',
    heapHead: 'grave',
  },
});
