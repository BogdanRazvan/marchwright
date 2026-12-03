/** Death Knight (barrow): an umber helm, a great axe, a crimson cape over stone plate. */
import { humanoid } from '../kit/humanoid';

export const deathKnight = humanoid({
  unit: 'death_knight',
  build: 'plate',
  weapon: 'axe2h',
  back: 'cape',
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
    armour: 'stone',
    legs: 'umber',
    feet: 'umber',
    garb: 'crimson',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'umber',
    heapHead: 'grave',
  },
});
