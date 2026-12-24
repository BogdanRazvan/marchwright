/** Yokozuna (empire): the champion: a white rope thick as an arm, folded lightning on it, a dragon of light over his shoulders. */
import { dynasty } from '../kit/dynasty';

export const yokozuna = dynasty({
  unit: 'yokozuna',
  body: 'wrestler',
  weapon: 'palm',
  style: 'melee',
  face: 'round',
  beard: 'goatee',
  gear: 'champion',
  team: 'apron',
  bulk: 2.6,
  trinkets: ['dragon', 'apron', 'rope'],
  colours: { garb: 'plum', trim: 'gold', skin: 'skinDark' },
});
