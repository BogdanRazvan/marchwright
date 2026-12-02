/** Risen Minion (barrow): a small skull and a rusty blade, a rag of grave green. */
import { humanoid } from '../kit/humanoid';

export const risenMinion = humanoid({
  unit: 'risen_minion',
  build: 'robe',
  weapon: 'sword',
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
    armour: 'umber',
    legs: 'umber',
    feet: 'umber',
    garb: 'grave',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'umber',
    heapHead: 'grave',
  },
});
