/** Risen Guard (barrow): an old rusted helm on a skull, sword and round shield, a grave green shroud. */
import { humanoid } from '../kit/humanoid';

export const risenGuard = humanoid({
  unit: 'risen_guard',
  build: 'light',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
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
    armour: 'darkSteel',
    legs: 'darkSteel',
    feet: 'umber',
    garb: 'grave',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'darkSteel',
    heapHead: 'grave',
  },
});
