/** Thera Monk (empire): an elder, bald with big ears and a long white beard, eyes aglow, rust robes and a two-handed axe. */
import { humanoid } from '../kit/humanoid';

export const theraMonk = humanoid({
  unit: 'thera_monk',
  build: 'robe',
  weapon: 'axe2h',
  style: 'melee',
  head: `
    ...kkkkkkk...
    .kkkkkkkkkll.
    .kkllllllllll
    lkllmmmmmmmml
    mmkllKlllKlll
    mmklllllllllll
    .mkhhhhhhhhl.
    .mhhhihhhhhh.
    ..jhhihhhhhh.
    ..jiihhhhhh..
    ...jiihhhh...
    ....jiihh....
    .....jji.....
  `,
  colours: {
    armour: 'rust',
    legs: 'rust',
    feet: 'leather',
    garb: 'rust',
    trim: 'gold',
    skin: 'skinDark',
    hair: 'hairGrey',
    heapHead: 'skinDark',
  },
});
