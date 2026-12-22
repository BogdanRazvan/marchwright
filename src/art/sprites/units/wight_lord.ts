/** Wight Lord (barrow): a horned barrow king in broken plate, paired sickles, a long cape. */
import { undead } from '../kit/undead';

export const wightLord = undead({
  unit: 'wight_lord',
  body: 'skeleton',
  weapon: 'sickles',
  face: 'skull',
  gear: 'horned',
  style: 'melee',
  team: 'cape',
  cape: 'long',
  plate: 'broken',
  colours: {
    garb: 'grave',
    trim: 'grave',
    armour: 'leather',
    headwear: 'leather',
  },
});
