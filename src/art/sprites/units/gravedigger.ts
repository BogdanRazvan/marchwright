/** Gravedigger (barrow): an undertaker bent under a coffin, in a tall hat, with a lantern and his shovel. */
import { undead } from '../kit/undead';

export const gravedigger = undead({
  unit: 'gravedigger',
  body: 'skeleton',
  weapon: 'shovel',
  face: 'skull',
  gear: 'tophat',
  style: 'spell',
  team: 'sash',
  stoop: 5,
  restAngle: 14,
  offhand: 'lantern',
  trinkets: ['coffin'],
  colours: {
    garb: 'grave',
    trim: 'grave',
    headwear: 'stone',
  },
});
