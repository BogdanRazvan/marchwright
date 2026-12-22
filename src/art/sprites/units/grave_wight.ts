/** Grave Wight (barrow): a cowled skeleton, a sickle in each hand. */
import { undead } from '../kit/undead';

export const graveWight = undead({
  unit: 'grave_wight',
  body: 'skeleton',
  weapon: 'sickles',
  face: 'skull',
  gear: 'hood',
  style: 'melee',
  team: 'sash',
  cape: 'ragged',
  colours: {
    garb: 'grave',
    trim: 'grave',
  },
});
