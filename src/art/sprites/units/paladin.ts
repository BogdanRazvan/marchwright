/** Paladin (templars): a silver circlet on short dark hair, bright plate, a white cape, sword and badge shield. */
import { humanoid } from '../kit/humanoid';

export const paladin = humanoid({
  unit: 'paladin',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_badge',
  back: 'cape',
  style: 'melee',
  head: `
    ............
    ..nnnnnnnnn.
    .hhhhhhhhhhh
    .hkllllllllh
    hkllllllllll
    hkllmmmmllll
    kklllolloll.
    kkllllllllll
    .kllliilllk.
    ..kiiiiiik..
    ...kkiikk...
  `,
  colours: {
    armour: 'steel',
    legs: 'steel',
    feet: 'steel',
    garb: 'linen',
    trim: 'trimTemplars',
    skin: 'skinLight',
    hair: 'hairDark',
    headwear: 'steel',
    heapHead: 'steel',
  },
});
