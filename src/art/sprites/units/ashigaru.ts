/** Ashigaru (empire): a conical jingasa hat over a gaunt, stubbled face, light lacquered armour, a spear. */
import { humanoid } from '../kit/humanoid';

export const ashigaru = humanoid({
  unit: 'ashigaru',
  build: 'light',
  weapon: 'spear',
  style: 'melee',
  head: `
    .....eeee.....
    ...eeffffgg...
    .eeffffffffgn.
    eeeeeeeeeeeeggn
    .gggggggggggnn.
    ...hkkkkkkl....
    ...kllllllll...
    ...kllmmlolll..
    ...kllllllllll.
    ...mlmlmlmlm...
    ...mlmmmmmll...
    ....mmmmmmm....
  `,
  colours: {
    armour: 'crimson',
    legs: 'night',
    feet: 'leather',
    garb: 'crimson',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
