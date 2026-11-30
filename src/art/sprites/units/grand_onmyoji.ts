/** Grand Onmyōji (empire, spec 0029): a gold eboshi over long white hair and a long white beard, glowing eyes, a black robe and gold cape, a wand and a book. */
import { humanoid } from '../kit/humanoid';

export const grandOnmyoji = humanoid({
  unit: 'grand_onmyoji',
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
    ..hhhhhhhhh.
    .hhikllllll.
    .hhkllhhhhll
    .hikllllKlll
    .hikllllllll
    .hi.mhhhhhhm
    .hi..hhhhhh.
    .ii..hhhhh..
    ......hhh...
  `,
  colours: {
    armour: 'gold',
    legs: 'night',
    feet: 'leather',
    garb: 'night',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'gold',
    heapHead: 'hairGrey',
  },
});
