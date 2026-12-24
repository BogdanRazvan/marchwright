/** Knight (templars): a flat topped great helm with a brass cross, sword and shield, on a dark horse hooded and draped in cloth to the knees. */
import { templar } from '../kit/templar';

export const knight = templar({
  unit: 'knight',
  body: 'knight',
  weapon: 'sword',
  offhand: 'shield_badge',
  style: 'melee',
  face: 'man',
  gear: 'greathelm',
  team: 'cape',
  back: 'cape',
  trinkets: ['plume'],
  mount: { coat: 'horseDark', mane: 'hairDark', tack: 'caparison' },
  colours: { garb: 'linen', armour: 'steel', trim: 'trimTemplars', headwear: 'steel' },
});
