/** The Iron Shogun (empire): a lord in black iron, horns wider than his shoulders, fire behind a full mask, a blade as long as a man. Twice a human's size. */
import { dynasty } from '../kit/dynasty';

export const ironShogun = dynasty({
  unit: 'iron_shogun',
  body: 'samurai',
  weapon: 'odachi',
  style: 'melee',
  face: 'proud',
  gear: 'warlord',
  team: 'cape',
  cape: true,
  bulk: 2,
  scale: 2,
  trinkets: ['embers'],
  colours: {
    garb: 'crimson',
    armour: 'darkSteel',
    trim: 'crimson',
    headwear: 'darkSteel',
    legs: 'night',
    light: 'ember',
  },
});
