/** Genin (empire): a young shinobi wrapped to the eyes, an iron plate at his brow, a long scarf and a straight short sword. */
import { dynasty } from './kit/dynasty';

export const genin = dynasty({
  unit: 'genin',
  body: 'shinobi',
  weapon: 'ninjato',
  style: 'melee',
  face: 'youth',
  gear: 'cowl',
  team: 'scarf',
  trinkets: ['scarf'],
  colours: { garb: 'night', trim: 'night', headwear: 'night', skin: 'skinLight' },
});
