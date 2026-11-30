/** Rikishi (empire, spec 0031): a young wrestler, a black topknot, bare skin, a dark mawashi, bare hands. */
import { humanoid } from '../kit/humanoid';

export const rikishi = humanoid({
  unit: 'rikishi',
  build: 'sumo',
  weapon: 'hand',
  style: 'melee',
  head: `
    ....hh......
    ...hiih.....
    ....hh......
    ..hhhhhhh...
    .hhiiiiihh..
    .hikllllll..
    .hkllllllll.
    .kllmmmmlll.
    .klllllolll.
    .mklllllllll
    .mkllllllllm
    ..mkllllllm.
    ...mmlllmm..
  `,
  colours: {
    armour: 'skinLight',
    legs: 'skinLight',
    feet: 'skinLight',
    garb: 'night',
    trim: 'night',
    skin: 'skinLight',
    hair: 'hairDark',
    heapHead: 'hairDark',
    tabard: 'skinLight',
  },
});
