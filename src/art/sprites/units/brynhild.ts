/** Brynhild (northmen): a gold crowned winged helm, silver hair, spread white wings, frost lit spear and shield. */
import { humanoid } from '../kit/humanoid';

export const brynhild = humanoid({
  unit: 'brynhild',
  build: 'light',
  weapon: 'spear',
  offhand: 'shield_round',
  back: 'wings',
  style: 'melee',
  head: `
    n...n.n.n...n
    nn..eeeee..nn
    nneeffffffgnn
    .efffffffffg.
    .gggogggoggg.
    hhkllllllllhh
    hhkllmmmmllhh
    hikklllollolh
    hikllllllllli
    hih.kllmmll.i
    hih..kllll..i
    hih.........i
    .i..........i
  `,
  colours: {
    armour: 'frost',
    legs: 'steel',
    feet: 'steel',
    garb: 'white',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'gold',
    heapHead: 'white',
  },
});
