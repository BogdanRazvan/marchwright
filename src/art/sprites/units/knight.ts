/** Knight (templars): a steel great helm, plate and tabard, sword and badge shield, on a dark horse. */
import { humanoid } from '../kit/humanoid';

export const knight = humanoid({
  unit: 'knight',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_badge',
  back: 'cape',
  style: 'melee',
  mount: { coat: 'horseDark', mane: 'hairDark' },
  head: `
    ...eeeeee...
    ..efffffffg.
    .efffffffffg
    .effffffffgg
    effffffffffg
    efffoooooooo
    effffffffffg
    efffgfffgffg
    effffffffffn
    .gfffffffffn
    .ggffffffgn.
    ..gnnnnnnn..
  `,
  colours: {
    armour: 'steel',
    legs: 'steel',
    feet: 'steel',
    garb: 'linen',
    trim: 'trimTemplars',
    skin: 'skinLight',
    hair: 'hairBrown',
    headwear: 'steel',
    heapHead: 'steel',
  },
});
