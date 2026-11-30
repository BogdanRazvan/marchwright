/** Frost Raider (northmen): an iron cap, a red mane and braided beard, a bear pelt over his shoulders and two hand axes. */
import { humanoid } from '../kit/humanoid';

export const frostRaider = humanoid({
  unit: 'frost_raider',
  build: 'light',
  weapon: 'axe',
  offhand: 'axe',
  back: 'pelt',
  style: 'melee',
  head: `
    ....eeeeee...
    ..eeffffffg..
    .efffffffffg.
    .ggggggggggg.
    hhkkllllllkh.
    hhkllmmmmlll.
    hikklllolloll
    hikllllllllll
    hihhhhhhhhhl.
    .ihhhihhhhhh.
    ..jhhihhhhh..
    ...jhhihhh...
    ....jhhih....
    .....jji.....
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'leather',
    feet: 'leather',
    garb: 'umber',
    trim: 'steel',
    skin: 'skinLight',
    hair: 'rust',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
