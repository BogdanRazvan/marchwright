/** Jōnin (empire): a dark hood, a red oni mask with fangs, dark wraps, a cape, and a shuriken in the hand that he throws. */
import { humanoid } from '../kit/humanoid';

export const jonin = humanoid({
  unit: 'jonin',
  build: 'light',
  weapon: 'shuriken',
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
