/** Marshal (templars): a mountain of a man, bald, a square black beard, spikes on his pauldrons, a kite shield and a flanged mace. */
import { templar } from '../kit/templar';

export const marshal = templar({
  unit: 'marshal',
  body: 'knight',
  weapon: 'mace',
  offhand: 'shield_kite',
  style: 'melee',
  face: 'man',
  beard: 'black',
  team: 'surcoat',
  bulk: 3,
  tall: 2,
  trinkets: ['spikes', 'gorget'],
  colours: { garb: 'linen', armour: 'steel', trim: 'trimTemplars', hair: 'hairDark', skin: 'skinTan' },
});
