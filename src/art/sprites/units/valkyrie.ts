/** Valkyrie (northmen): a winged steel helm, long golden hair, white wings, a spear and a round shield. */
import { humanoid } from '../kit/humanoid';

export const valkyrie = humanoid({
  unit: 'valkyrie',
  build: 'light',
  weapon: 'spear',
  offhand: 'shield_round',
  back: 'wings',
  style: 'melee',
  head: `
    n...........n
    nn..eeeee..nn
    .neeffffffgn.
    .efffffffffg.
    .ggggggggggg.
    hhkllllllllhh
    hhkllmmmmllhh
    hikklllollolh
    hikllllllllli
    hih.kllmmll.i
    hih..kllll..i
    hih.........i
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'leather',
    feet: 'leather',
    garb: 'white',
    trim: 'steel',
    skin: 'skinLight',
    hair: 'hairBlond',
    headwear: 'steel',
    heapHead: 'white',
  },
});
