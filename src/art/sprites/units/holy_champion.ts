/** Holy Champion (templars): a golden crown, a full white beard, gilded plate, a white cape, sword and kite shield. */
import { humanoid } from '../kit/humanoid';

export const holyChampion = humanoid({
  unit: 'holy_champion',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_kite',
  back: 'cape',
  style: 'melee',
  head: `
    ..n.n.n.n...
    ..nnnnnnnnn.
    .hhhhhhhhhhh
    .hkllllllllh
    hkllllllllll
    hkllmmmmllll
    kklllolloll.
    kkhhhhhhhhhh
    .hhhhhhhhhh.
    ..hhhhhhhh..
    ...hhhhhh...
  `,
  colours: {
    armour: 'gold',
    legs: 'steel',
    feet: 'steel',
    garb: 'linen',
    trim: 'trimTemplars',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'gold',
    heapHead: 'gold',
  },
});
