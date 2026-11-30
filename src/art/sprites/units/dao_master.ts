/** Dao Master (empire, spec 0028): an old sage, white hair and a long white beard under a gold crown, deep jade robe, staff and book. */
import { humanoid } from '../kit/humanoid';

export const daoMaster = humanoid({
  unit: 'dao_master',
  build: 'robe',
  weapon: 'staff',
  offhand: 'book',
  back: 'cape',
  style: 'spell',
  head: `
    ....eYeYe...
    ....efffg...
    ...hhhhhhh..
    ..hhhhhhhhh.
    .hhikllllll.
    .hhkllhhhhll
    .hikllllolll
    .hikllllllll
    .hi.mhhhhhhm
    .hi..hhhhhh.
    .ii..hhhhh..
    ......hhh...
  `,
  colours: {
    armour: 'jade',
    legs: 'jade',
    feet: 'leather',
    garb: 'jade',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'gold',
    heapHead: 'hairGrey',
  },
});
