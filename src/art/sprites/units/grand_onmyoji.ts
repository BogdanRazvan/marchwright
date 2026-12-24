/** Grand Onmyoji (empire): a gilt cap winged with paper, a white beard, a five pointed seal burning behind him, a war fan. */
import { dynasty } from '../kit/dynasty';

export const grandOnmyoji = dynasty({
  unit: 'grand_onmyoji',
  body: 'robe',
  weapon: 'fan',
  style: 'spell',
  face: 'elder',
  beard: 'long',
  gear: 'highcourt',
  team: 'robe',
  bulk: 0.6,
  trinkets: ['seal'],
  colours: { garb: 'night', trim: 'gold', headwear: 'gold', hair: 'hairGrey' },
});
