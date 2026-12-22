/** Gravedigger (barrow): a skeleton in rags, still carrying his shovel. */
import { undead } from '../kit/undead';

export const gravedigger = undead({
  unit: 'gravedigger',
  body: 'skeleton',
  weapon: 'shovel',
  face: 'skull',
  gear: 'hood',
  style: 'spell',
  team: 'sash',
  colours: {
    garb: 'grave',
    trim: 'grave',
  },
});
