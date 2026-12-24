/** Monk (templars): round and merry, tonsured, a brown habit tied with rope, a lantern at his hip, reading from an open book. */
import { templar } from '../kit/templar';

export const monk = templar({
  unit: 'monk',
  body: 'cleric',
  weapon: 'hand',
  offhand: 'book',
  style: 'spell',
  face: 'round',
  hair: 'tonsure',
  team: 'panel',
  bulk: 3,
  tall: -2,
  trinkets: ['rope', 'lantern'],
  colours: { garb: 'umber', armour: 'umber', trim: 'gold', hair: 'hairBrown', skin: 'skinTan' },
});
