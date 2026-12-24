/** Rikishi (empire): a young wrestler, a plain knot of hair, a dark belt with its cords hanging. */
import { dynasty } from '../kit/dynasty';

export const rikishi = dynasty({
  unit: 'rikishi',
  body: 'wrestler',
  weapon: 'palm',
  style: 'melee',
  face: 'round',
  gear: 'chonmage',
  team: 'apron',
  bulk: -1,
  colours: { garb: 'night', trim: 'night', skin: 'skinLight' },
});
