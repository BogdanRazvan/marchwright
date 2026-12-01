/** Ulfhednar (northmen): a horned iron cap, long dark hair and forked beard, frost-lit eyes, a leather jerkin under a black wolf pelt, a bearded greataxe. */
import { humanoid } from '../kit/humanoid';

export const ulfhednar = humanoid({
  unit: 'ulfhednar',
  build: 'light',
  weapon: 'axe2h',
  back: 'pelt',
  style: 'melee',
  head: `
    e...........e
    ef..ssssss.fe
    .fgsttttttsg.
    ..ssssssssss.
    hhhkllllllkh.
    hhkllKKmKKl..
    hikklllolloll
    hikllllllllll
    hihhhhhhhhhl.
    hihhhi.hhhhh.
    .jhhh...hhhh.
    .jhh.....hh..
    ..j.......j..
  `,
  colours: {
    // A hardened leather jerkin.
    armour: 'leather',
    legs: 'leather',
    feet: 'leather',
    // A black wolf pelt.
    garb: 'hairDark',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairDark',
    // Bone horns on the cap.
    headwear: 'linen',
    eyes: 'frost',
    heapHead: 'darkSteel',
  },
});
