/** Bearsark (northmen): a wild red mane and forked beard, bare chested under a bear pelt, two hand axes. */
import { humanoid } from '../kit/humanoid';

export const bearsark = humanoid({
  unit: 'bearsark',
  build: 'light',
  weapon: 'axe',
  offhand: 'axe',
  back: 'pelt',
  style: 'melee',
  head: `
    .h.hh.hh.h...
    hhhhhhhhhhih.
    .hhhhhhhhhhih
    hhhkkkkkkhhi.
    hhkllllllkhh.
    .hkllmmmmll..
    hikklllolloll
    hikllllllllll
    .ihhhhhhhhhl.
    ..ihhh.hhhh..
    ..jhh...hhi..
    ..jh.....hi..
    ...j.....j...
  `,
  colours: {
    // Bare chested: the torso in skin.
    armour: 'skinLight',
    legs: 'leather',
    feet: 'leather',
    // A brown bear pelt.
    garb: 'umber',
    trim: 'darkSteel',
    skin: 'skinLight',
    hair: 'rust',
    heapHead: 'rust',
  },
});
