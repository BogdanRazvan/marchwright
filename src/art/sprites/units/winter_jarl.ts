/** Winter Jarl (northmen): a silver circlet on long white hair, a long white beard, mail, a frost-blue cape and a greataxe. */
import { humanoid } from '../kit/humanoid';

export const winterJarl = humanoid({
  unit: 'winter_jarl',
  build: 'plate',
  weapon: 'axe2h',
  back: 'cape',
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
    armour: 'steel',
    legs: 'darkSteel',
    feet: 'leather',
    garb: 'frost',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairGrey',
    heapHead: 'hairGrey',
  },
});
