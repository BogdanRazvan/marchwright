/** Ashigaru (empire): a foot soldier under a lacquered hat wider than his shoulders, a banner on his back, a yari. */
import { dynasty } from '../kit/dynasty';

export const ashigaru = dynasty({
  unit: 'ashigaru',
  body: 'samurai',
  weapon: 'yari',
  style: 'melee',
  face: 'youth',
  gear: 'jingasa',
  team: 'plates',
  bulk: -1,
  trinkets: ['banner'],
  colours: { garb: 'umber', armour: 'crimson', trim: 'cloth', headwear: 'darkSteel', legs: 'umber' },
});
