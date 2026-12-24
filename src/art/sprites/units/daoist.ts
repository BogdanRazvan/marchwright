/** Daoist (empire): a lotus crown with long ribbons, black hair to the waist, a cape in his side's colour, a horsetail whisk. */
import { dynasty } from '../kit/dynasty';

export const daoist = dynasty({
  unit: 'daoist',
  body: 'robe',
  weapon: 'whisk',
  style: 'spell',
  face: 'man',
  beard: 'goatee',
  gear: 'daocrown',
  team: 'cape',
  cape: true,
  tall: 1,
  trinkets: ['charms'],
  colours: { garb: 'jadeDeep', trim: 'gold', light: 'jade' },
});
