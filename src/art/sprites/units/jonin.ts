/** Jōnin (empire): a dark hood, a red oni mask with fangs, dark wraps, a sword, and shuriken thrown from the hand. */
import { humanoid } from '../kit/humanoid';

export const jonin = humanoid({
  unit: 'jonin',
  build: 'light',
  weapon: 'sword',
  back: 'cape',
  style: 'throw',
  head: `
    ...eeeeee...
    ..efffffffg.
    .efffffffffg
    .effGGGGGGfg
    effGHoHHoHgg
    effGHHHHHHHg
    effGHWHWHHg.
    .ffGHHHHHHf.
    .ggGIIIIIIg.
    ..gggggggg..
  `,
  colours: {
    armour: 'night',
    legs: 'night',
    feet: 'night',
    garb: 'night',
    trim: 'crimson',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'night',
    heapHead: 'night',
  },
});
