/** Jonin (empire): a horned demon's mask in a black hood, a throwing star as wide as his back, stars in his hand. */
import { dynasty } from '../kit/dynasty';

export const jonin = dynasty({
  unit: 'jonin',
  body: 'shinobi',
  weapon: 'star',
  style: 'throw',
  flight: 'star',
  face: 'man',
  gear: 'oni',
  team: 'scarf',
  tall: 2,
  bulk: 0.5,
  trinkets: ['greatstar', 'scarf'],
  colours: { garb: 'night', trim: 'gold', headwear: 'night' },
});
