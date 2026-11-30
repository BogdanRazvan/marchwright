/** Yokozuna (empire, spec 0031): the champion, a bun with a gold pin, big ears, the white rope at his waist. */
import { humanoid } from '../kit/humanoid';

export const yokozuna = humanoid({
  unit: 'yokozuna',
  build: 'sumo3',
  weapon: 'hand',
  style: 'melee',
  head: `
    ...YhhhZ....
    ...hiiih....
    ....hhh.....
    ..hhhhhhh...
    .hhiiiiihh..
    .hikllllll..
    lhkllllllll.
    mkllmmmmlll.
    mklllllolll.
    .mklllllllll
    .mkllllllllm
    ..mkllllllm.
    ...mmlllmm..
  `,
  colours: {
    armour: 'skinDark',
    legs: 'skinDark',
    feet: 'skinDark',
    garb: 'linen',
    trim: 'gold',
    skin: 'skinDark',
    hair: 'hairDark',
    heapHead: 'hairDark',
    tabard: 'skinDark',
  },
});
