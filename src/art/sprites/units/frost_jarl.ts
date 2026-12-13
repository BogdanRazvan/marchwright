/** The Frost Jarl (northmen, act 3's boss): a horned crown of black iron, a white braided beard, frost-lit eyes, a white bear pelt and a greataxe. Twice a human's size. */
import { humanoid } from '../kit/humanoid';

export const frostJarl = humanoid({
  unit: 'frost_jarl',
  build: 'light',
  weapon: 'axe2h',
  back: 'pelt',
  scale: 2,
  style: 'melee',
  head: `
    e...........e
    ef..ssssss.fe
    .fgsttttttsg.
    ..ssssssssss.
    hhhkllllllkh.
    hhkllKKmKKl..
    hikklllolloll
    hikllllllllll
    hihhhhhhhhhl.
    hihhhi.hhhhh.
    .jhhh...hhhh.
    .jhh.....hh..
    ..j.......j..
  `,
  colours: {
    // Dark mail under the pelt.
    armour: 'darkSteel',
    legs: 'leather',
    feet: 'leather',
    // A white bear pelt.
    garb: 'white',
    trim: 'frost',
    skin: 'skinLight',
    hair: 'white',
    // Black iron horns.
    headwear: 'darkSteel',
    eyes: 'frost',
    heapHead: 'darkSteel',
  },
});
