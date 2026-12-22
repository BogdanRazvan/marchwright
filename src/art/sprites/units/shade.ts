/** Shade (barrow): a small hooded ghost with a sickle. */
import { undead } from '../kit/undead';

export const shade = undead({
  unit: 'shade',
  body: 'ghost',
  weapon: 'sickle',
  face: 'skull',
  gear: 'hood',
  style: 'melee',
  team: 'hood',
  colours: {
    garb: 'grave',
    trim: 'grave',
    bone: 'spectre',
  },
});
