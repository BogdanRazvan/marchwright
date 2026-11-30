/** Sekiwake (empire, spec 0031): a ranked wrestler, a heavy brow and a scar, a crimson mawashi, bare hands. */
import { humanoid } from '../kit/humanoid';

export const sekiwake = humanoid({
  unit: 'sekiwake',
  build: 'sumo2',
  weapon: 'hand',
  style: 'melee',
  head: `
    ....hh......
    ...hiih.....
    ....hh......
    ..hhhhhhh...
    .hhiiiiihh..
    .himmmmmmm..
    .hkllllllll.
    .kllmmmmlll.
    .kllmllolll.
    .mklllmlllll
    .mkllllllllm
    ..mkllllllm.
    ...mmlllmm..
  `,
  colours: {
    armour: 'skinTan',
    legs: 'skinTan',
    feet: 'skinTan',
    garb: 'crimson',
    trim: 'crimson',
    skin: 'skinTan',
    hair: 'hairDark',
    heapHead: 'hairDark',
    tabard: 'skinTan',
  },
});
