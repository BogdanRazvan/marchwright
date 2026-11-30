/** Daoist (empire, spec 0028): a gold circlet over a black topknot, a thin goatee, a dark jade robe, a cape and a staff. */
import { humanoid } from '../kit/humanoid';

export const daoist = humanoid({
  unit: 'daoist',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: `
    .....efe....
    ....effgg...
    ...hhhhhhh..
    ..hhiiiiihh.
    ..hikllllll.
    .hkllmmmmlll
    .mkllllolll.
    .mklllllllll
    ..mkllllllm.
    ...mlmmmmhi.
    ....mmllhi..
    .....mmhh...
  `,
  colours: {
    armour: 'jadeDeep',
    legs: 'jadeDeep',
    feet: 'leather',
    garb: 'jadeDeep',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'gold',
    heapHead: 'gold',
  },
});
