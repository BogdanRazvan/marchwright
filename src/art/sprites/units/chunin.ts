/** Chunin (empire): a tail of black hair, a cloth over his mouth, a coat in his side's colour and a kunai in each hand. */
import { dynasty } from '../kit/dynasty';

export const chunin = dynasty({
  unit: 'chunin',
  body: 'shinobi',
  weapon: 'kunai',
  pair: true,
  style: 'melee',
  face: 'man',
  gear: 'topknot',
  team: 'coat',
  tall: 1,
  trinkets: ['katana'],
  colours: { garb: 'night', trim: 'crimson', headwear: 'night', legs: 'night' },
});
