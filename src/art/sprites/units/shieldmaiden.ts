/** Shieldmaiden (northmen): a feathered iron cap, blond braids, a fur collar, a spear and a round shield. */
import { humanoid } from '../kit/humanoid';

export const shieldmaiden = humanoid({
  unit: 'shieldmaiden',
  build: 'light',
  weapon: 'spear',
  offhand: 'shield_round',
  back: 'pelt',
  style: 'melee',
  head: `
    .....nn......
    ....eeeee....
    ..eeffffffg..
    .efffffffffg.
    .ggggggggggg.
    hhkllllllllh.
    hhkllmmmmll..
    hikklllolloll
    hikllllllllll
    hi.kllmmlll..
    hi..klllll...
    .i...........
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'leather',
    feet: 'leather',
    garb: 'umber',
    trim: 'darkSteel',
    skin: 'skinLight',
    hair: 'hairBlond',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
