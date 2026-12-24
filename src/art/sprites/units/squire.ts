/** Squire (templars): a boy under his master's war hat, too big for him, a blanket roll and a spare sword on his back, a wooden round shield. */
import { templar } from '../kit/templar';

export const squire = templar({
  unit: 'squire',
  body: 'knight',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  face: 'youth',
  hair: 'mop',
  gear: 'bigkettle',
  team: 'surcoat',
  tall: -2,
  bulk: -1,
  trinkets: ['bedroll'],
  colours: { garb: 'umber', armour: 'steel', trim: 'trimTemplars', hair: 'hairBrown', headwear: 'steel' },
});
