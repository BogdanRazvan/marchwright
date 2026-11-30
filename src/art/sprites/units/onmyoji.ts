/** Onmyōji (empire, spec 0029): a tall black eboshi over long black hair, a thin mustache, a white robe under an indigo cape, a wand and a book. */
import { humanoid } from '../kit/humanoid';

export const onmyoji = humanoid({
  unit: 'onmyoji',
  build: 'robe',
  weapon: 'wand',
  offhand: 'book',
  back: 'cape',
  style: 'spell',
  head: `
    ......ee....
    .....efg....
    .....efg....
    ....eeffg...
    ...hhhhhhh..
    ..hhiiiiihh.
    ..hikllllll.
    .hkllmmmmlll
    .hikllllolll
    .hikllllllll
    .hi.lliiiill
    .hi..mllll..
    ......mmm...
  `,
  colours: {
    armour: 'indigo',
    legs: 'indigo',
    feet: 'leather',
    garb: 'linen',
    trim: 'trimEmpire',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'night',
    heapHead: 'night',
  },
});
