/** Winter Jarl (northmen): a silver circlet on long white hair, a long white beard, mail under a grey wolf pelt, and a greataxe. */
import { humanoid } from '../kit/humanoid';

export const winterJarl = humanoid({
  unit: 'winter_jarl',
  build: 'light',
  weapon: 'axe2h',
  back: 'pelt',
  style: 'melee',
  head: `
    ....hhhhhh...
    ..hhhhhhhhi..
    .hhhhhhhhhhi.
    .sstssssttsi.
    hhhkllllllkh.
    hhkllmmmmll..
    hikklllolloll
    hikllllllllll
    hihhhhhhhhhl.
    hihhhihhhhhh.
    .jhhhihhhhhh.
    .jhhihhhhhh..
    ..jhhihhhh...
    ...jhhihh....
    ....jjii.....
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'leather',
    feet: 'leather',
    // A grey wolf pelt.
    garb: 'stone',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairGrey',
    heapHead: 'hairGrey',
  },
});
