/** Oathsworn (templars): a nasal helm over long fair hair, bright plate, a white tabard, sword and badge shield. */
import { humanoid } from '../kit/humanoid';

export const oathsworn = humanoid({
  unit: 'oathsworn',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_badge',
  style: 'melee',
  head: `
    ....eeeee...
    ..eeffffffg.
    .effffffffgg
    .gggggfgggg.
    hhkllllllhhh
    hhkllmmmmlhh
    hikklllollhh
    hikllllllllh
    hih.kllmmlhh
    hih..kllllih
    .i.....kk..i
  `,
  colours: {
    armour: 'steel',
    legs: 'steel',
    feet: 'steel',
    garb: 'linen',
    trim: 'trimTemplars',
    skin: 'skinLight',
    hair: 'hairBlond',
    headwear: 'steel',
    heapHead: 'steel',
  },
});
