/** Shambler (barrow): a fresh corpse, bent and slack, ribs torn open, clawed hands. */
import { undead } from '../kit/undead';

export const shambler = undead({
  unit: 'shambler',
  body: 'rot',
  weapon: 'claws',
  face: 'rot',
  style: 'melee',
  team: 'sash',
  bulk: 0,
  colours: {
    garb: 'umber',
    trim: 'grave',
  },
});
