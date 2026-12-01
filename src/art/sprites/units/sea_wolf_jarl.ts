/** Sea Wolf Jarl (northmen): a whale-bone crown, long white hair and beard, mail under a dark bull-seal pelt, a harpoon. */
import { humanoid } from '../kit/humanoid';

export const seaWolfJarl = humanoid({
  unit: 'sea_wolf_jarl',
  build: 'light',
  weapon: 'spear',
  back: 'pelt',
  style: 'throw',
  head: `
    .e.e.e.e.e...
    .efefefefeg..
    .fffffffffg..
    hhhhhhhhhhhi.
    hhkllllllllh.
    hhkllmmmmll..
    hikklllolloll
    hikllllllllll
    hihhhhhhhhhl.
    hihhhihhhhhh.
    hihhhihhhhhh.
    .jhhihhhhhh..
    ..jhhihhhh...
    ...jhhihh....
    ....jjii.....
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'leather',
    feet: 'leather',
    // A dark bull-seal pelt.
    garb: 'horseDark',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairGrey',
    // Whale bone.
    headwear: 'linen',
    heapHead: 'hairGrey',
  },
});
