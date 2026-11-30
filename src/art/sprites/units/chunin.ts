/** Chūnin (empire): a topknot over a dark bandana, a black half mask, dark wraps and a knife in each hand. */
import { humanoid } from '../kit/humanoid';

export const chunin = humanoid({
  unit: 'chunin',
  build: 'light',
  weapon: 'dagger',
  offhand: 'dagger',
  style: 'melee',
  head: `
    ....hh......
    ...hhh......
    ..eeeeeeee..
    .efffffffeg.
    efffffffffgg
    efkkkkkkkkgf
    .kllllmmmlo.
    .kllllolllll
    .GGGGGGGGGG.
    .GHHGHHGHHG.
    ..GHHHHHHI..
    ...IIIIII...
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
  },
});
