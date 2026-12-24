/** The Masterless Blade (empire): a ronin under a straw hat, a dark coat, a long blade and a scarf on the wind. Twice a human's size. */
import { dynasty } from '../kit/dynasty';

export const masterlessBlade = dynasty({
  unit: 'masterless_blade',
  body: 'shinobi',
  weapon: 'odachi',
  style: 'melee',
  face: 'man',
  beard: 'goatee',
  gear: 'jingasa',
  team: 'scarf',
  bulk: 1,
  tall: 1,
  trinkets: ['scarf', 'katana'],
  scale: 2,
  colours: { garb: 'night', trim: 'crimson', headwear: 'leather' },
});
