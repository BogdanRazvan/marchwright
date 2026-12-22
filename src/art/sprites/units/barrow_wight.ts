/** Barrow Wight (barrow): a helmed skeleton with a rusted sickle. */
import { undead } from '../kit/undead';

export const barrowWight = undead({
  unit: 'barrow_wight',
  body: 'skeleton',
  weapon: 'sickle',
  face: 'skull',
  gear: 'helm',
  style: 'melee',
  team: 'sash',
  trinkets: ['pelt', 'beard'],
  colours: {
    garb: 'grave',
    trim: 'linen',
    armour: 'umber',
    headwear: 'darkSteel',
  },
});
