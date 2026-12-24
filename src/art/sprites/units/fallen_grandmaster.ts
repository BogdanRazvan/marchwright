/** The Fallen Grandmaster (templars): dulled plate, a white beard, vows still pinned to his chest, a mace and the order's shield. Twice a human's size. */
import { templar } from '../kit/templar';

export const fallenGrandmaster = templar({
  unit: 'fallen_grandmaster',
  body: 'knight',
  weapon: 'mace',
  offhand: 'shield_kite',
  style: 'melee',
  face: 'gaunt',
  hair: 'long',
  beard: 'white',
  gear: 'circlet',
  team: 'cape',
  back: 'cape',
  bulk: 3,
  trinkets: ['oaths', 'halo'],
  scale: 2,
  colours: { garb: 'crimson', armour: 'stone', trim: 'trimTemplars', hair: 'hairGrey', headwear: 'stone' },
});
