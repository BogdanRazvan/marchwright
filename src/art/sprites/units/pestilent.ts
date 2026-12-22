/** Pestilent (barrow): swollen with boils, the censer pouring smoke. */
import { undead } from '../kit/undead';

export const pestilent = undead({
  unit: 'pestilent',
  body: 'rot',
  weapon: 'censer',
  face: 'beak',
  gear: 'coif',
  style: 'spell',
  team: 'sash',
  robe: true,
  bulk: 1.5,
  trinkets: ['boils'],
  colours: {
    garb: 'umber',
    trim: 'grave',
    flesh: 'grave',
  },
});
