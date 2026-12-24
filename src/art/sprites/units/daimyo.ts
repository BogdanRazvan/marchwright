/** Daimyo (empire): a crescent moon of gold on his helm, an iron mask, black lacquer, a banner behind him and a cross bladed spear. */
import { dynasty } from '../kit/dynasty';

export const daimyo = dynasty({
  unit: 'daimyo',
  body: 'samurai',
  weapon: 'jumonji',
  style: 'melee',
  face: 'proud',
  gear: 'crescent',
  team: 'plates',
  bulk: 1,
  tall: -1,
  trinkets: ['banner'],
  colours: { garb: 'crimson', armour: 'darkSteel', trim: 'crimson', headwear: 'darkSteel', legs: 'crimson' },
});
