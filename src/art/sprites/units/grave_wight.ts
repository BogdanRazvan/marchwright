/** Grave Wight (barrow): a cowled skeleton, a sickle in each hand. */
import { undead } from '../kit/undead';

export const graveWight = undead({
  unit: 'grave_wight',
  body: 'skeleton',
  weapon: 'sickles',
  face: 'skull',
  gear: 'antlers',
  style: 'melee',
  team: 'cape',
  tall: 2,
  trinkets: ['pelt', 'bones'],
  cape: 'ragged',
  colours: {
    garb: 'grave',
    trim: 'grave',
    armour: 'stone',
  },
});
