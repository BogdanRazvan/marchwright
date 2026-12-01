/** Galdr Elder (northmen): antlers, frost-lit eyes, long white hair and braided beard, a dark robe under a white fur pelt, a rune staff. */
import { humanoid } from '../kit/humanoid';

export const galdrElder = humanoid({
  unit: 'galdr_elder',
  build: 'robe',
  weapon: 'staff',
  back: 'pelt',
  style: 'spell',
  head: `
    e.e.....e.e..
    .ee.....ee...
    ..eehhhhee...
    ..hhhhhhhhi..
    .hhhhhhhhhhi.
    hhhkllllllkh.
    hhklKKmKKll..
    hikklllolloll
    hikllllllllll
    hihhhhhhhhhl.
    hi.hhihhhh...
    hi..hhihh....
    ji...hih.....
    j.....hi.....
    ......j......
  `,
  colours: {
    armour: 'hairDark',
    legs: 'hairDark',
    feet: 'leather',
    // A white fur pelt.
    garb: 'linen',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairGrey',
    // Bone antlers.
    headwear: 'cloth',
    eyes: 'frost',
    heapHead: 'hairGrey',
  },
});
