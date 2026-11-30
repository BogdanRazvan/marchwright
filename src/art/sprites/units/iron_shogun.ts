/** The Iron Shogun (empire, legendary): a black kabuto with great gold horns, an oni mask, red glowing eyes, dark plate, a greatsword and cape. Twice a human's size. */
import { humanoid } from '../kit/humanoid';

export const ironShogun = humanoid({
  unit: 'iron_shogun',
  build: 'plate',
  weapon: 'gsword',
  back: 'cape',
  scale: 2,
  style: 'melee',
  head: `
    Y..........Y
    YY........YY
    .YY.eeee.YY.
    ..Yefffffg..
    .efffffffgg.
    eeeeeeeeeegg
    gfGGGGGGGGgf
    gfGKKGGKKHgf
    .fGHHHHHHHf.
    .fGHWHHWHHf.
    ..GIIIIIII..
    ...IIIIII...
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'darkSteel',
    feet: 'darkSteel',
    garb: 'crimson',
    trim: 'crimson',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
