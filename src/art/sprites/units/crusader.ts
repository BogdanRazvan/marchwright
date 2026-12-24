/** Crusader (templars): a gilded, crowned great helm with a white cross for a face and light behind the slit, a plume and a cape to the heels, a greatsword that shines. */
import { templar } from '../kit/templar';

export const crusader = templar({
  unit: 'crusader',
  body: 'knight',
  weapon: 'gsword',
  style: 'melee',
  face: 'man',
  gear: 'crossedhelm',
  team: 'cape',
  back: 'cape',
  bulk: 1,
  trinkets: ['plume'],
  colours: { garb: 'linen', armour: 'steel', trim: 'gold', headwear: 'gold', blade: 'light' },
});
