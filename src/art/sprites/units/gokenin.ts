/** Gokenin (empire): a samurai in red laced plate, winged helm and drooping mustache, a naginata, his sword at his belt. */
import { dynasty } from '../kit/dynasty';

export const gokenin = dynasty({
  unit: 'gokenin',
  body: 'samurai',
  weapon: 'naginata',
  style: 'melee',
  face: 'proud',
  beard: 'thin',
  gear: 'kabuto',
  team: 'plates',
  trinkets: ['katana'],
  colours: { garb: 'night', armour: 'crimson', trim: 'gold', headwear: 'darkSteel', legs: 'night' },
});
