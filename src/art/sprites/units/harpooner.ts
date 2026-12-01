/** Harpooner (northmen): black braids and stubble, a grey seal-skin pelt and a harpoon to throw. */
import { humanoid } from '../kit/humanoid';

export const harpooner = humanoid({
  unit: 'harpooner',
  build: 'light',
  weapon: 'spear',
  back: 'pelt',
  style: 'throw',
  head: `
    ....hhhhhh...
    ..hhhhhhhhi..
    .hhhhhhhhhhi.
    .hhkkkkkkkhi.
    hhkllllllllh.
    hikllmmmmll..
    hikklllolloll
    hikllllllllll
    hiklmlmlmlml.
    hi.lmmmmmml..
    hi...........
    ji...........
    j............
  `,
  colours: {
    armour: 'leather',
    legs: 'leather',
    feet: 'leather',
    // A grey seal pelt.
    garb: 'stone',
    trim: 'darkSteel',
    skin: 'skinLight',
    hair: 'hairDark',
    heapHead: 'hairDark',
  },
});
