/** Sekiwake (empire): a ranked wrestler, hair folded like a leaf, an embroidered apron fringed in gold. */
import { dynasty } from '../kit/dynasty';

export const sekiwake = dynasty({
  unit: 'sekiwake',
  body: 'wrestler',
  weapon: 'palm',
  style: 'melee',
  face: 'round',
  gear: 'oicho',
  team: 'apron',
  bulk: 1,
  trinkets: ['apron'],
  colours: { garb: 'crimson', trim: 'gold', skin: 'skinTan' },
});
