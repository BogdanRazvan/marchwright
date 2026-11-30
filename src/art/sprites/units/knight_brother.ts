/** Knight Brother (templars): a mail coif, tonsure and long grey beard, plate and a black tabard, a lance with a pennant, on a grey horse. */
import { humanoid } from '../kit/humanoid';

export const knightBrother = humanoid({
  unit: 'knight_brother',
  build: 'plate',
  weapon: 'lance',
  style: 'melee',
  mount: { coat: 'horseGrey', mane: 'linen' },
  head: `
    ...eeeeee...
    ..efffffffg.
    .effffffffgg
    .effkkkkkfg.
    effklllllll.
    efklmmmmmmll
    efkllllollll
    effklllllllll
    effhhhhhhhhl
    .fhhhihhhhhh
    .ghihhhhhhh.
    ..ghiihhhhh.
    ...gjiihhi..
    ....jjiii...
  `,
  colours: {
    armour: 'steel',
    legs: 'steel',
    feet: 'steel',
    garb: 'linen',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'steel',
    heapHead: 'steel',
  },
});
