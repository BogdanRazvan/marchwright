/** Summoned Genin (empire): a dark cowl and cloth mask, eyes glowing blue, dark wraps and a sword. */
import { humanoid } from '../kit/humanoid';

export const joninGenin = humanoid({
  unit: 'jonin_genin',
  build: 'light',
  weapon: 'sword',
  style: 'melee',
  head: `
    ...eeeeee...
    ..efffffffg.
    .efffffffffg
    .effkkkkkkfg
    effkKlllKlfg
    effGGGGGGGGg
    effGHHHHHHHg
    .ffGHHHHHHf.
    .ggGIIIIIIg.
    ..gggggggg..
  `,
  colours: {
    armour: 'night',
    legs: 'night',
    feet: 'night',
    garb: 'night',
    trim: 'night',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'night',
    heapHead: 'night',
    eyes: 'frost',
  },
});
