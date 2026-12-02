/** Raider (northmen): a fair topknot and stubble, a grey wolf pelt, hand axe and round shield. */
import { humanoid } from '../kit/humanoid';

export const raider = humanoid({
  unit: 'raider',
  build: 'light',
  weapon: 'axe',
  offhand: 'shield_round',
  back: 'pelt',
  style: 'melee',
  head: `
    .....hh......
    ....hhhh.....
    ..hhhhhhhh...
    .hhkkkkkkhh..
    .hkllllllkh..
    .hkllmmmmll..
    .kklllolloll.
    .kkllllllllll
    ..kllmmllllk.
    ..kmmmmmmmk..
    ...kkkkkkk...
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'leather',
    feet: 'leather',
    garb: 'umber',
    trim: 'darkSteel',
    skin: 'skinLight',
    hair: 'hairBlond',
    headwear: 'leather',
    heapHead: 'umber',
  },
});
