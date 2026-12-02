/** Reaver (northmen): pale braids and a braided beard, rime on his mail, a white wolf pelt, axe and round shield. */
import { humanoid } from '../kit/humanoid';

export const reaver = humanoid({
  unit: 'reaver',
  build: 'light',
  weapon: 'axe',
  offhand: 'shield_round',
  back: 'pelt',
  style: 'melee',
  head: `
    ...hhhhhhh...
    ..hhhhhhhhhh.
    .hhkkkkkkkhh.
    hhkllllllllkh
    hhkllmmmmllkh
    hikklllolloih
    hikllllllllih
    hiihmmmmmmhih
    hi.hhhhhhh.ih
    hi..hhihh..ih
    .i...hih...i.
    .....hih.....
  `,
  colours: {
    armour: 'frost',
    legs: 'leather',
    feet: 'leather',
    garb: 'white',
    trim: 'darkSteel',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'darkSteel',
    heapHead: 'white',
  },
});
