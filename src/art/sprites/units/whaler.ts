/** Whaler (northmen): an iron cap, a full black beard, a tusk necklace, a pale seal pelt and a harpoon. */
import { humanoid } from '../kit/humanoid';

export const whaler = humanoid({
  unit: 'whaler',
  build: 'light',
  weapon: 'spear',
  back: 'pelt',
  style: 'throw',
  head: `
    ....eeeeee...
    ..eeffffffg..
    .efffffffffg.
    .ggggggggggg.
    hhkllllllllh.
    hhkllmmmmll..
    hikklllolloll
    hikllllllllll
    hihhhhhhhhhl.
    .ihhhhhhhhhh.
    ..WhWhWhWhh..
    ...jhhihhh...
    .....jji.....
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'leather',
    feet: 'leather',
    // A pale harp-seal pelt.
    garb: 'horseGrey',
    trim: 'darkSteel',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
