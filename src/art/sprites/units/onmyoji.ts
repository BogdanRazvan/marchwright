/** Onmyoji (empire): a tall black cap, hair down his back, court white over indigo, foxfire in the air about him and a wand of folded paper. */
import { dynasty } from '../kit/dynasty';

export const onmyoji = dynasty({
  unit: 'onmyoji',
  body: 'robe',
  weapon: 'gohei',
  style: 'spell',
  face: 'man',
  gear: 'eboshi',
  team: 'cape',
  cape: true,
  trinkets: ['foxfire'],
  colours: { garb: 'linen', trim: 'indigo', headwear: 'night', skin: 'skinLight', light: 'frost' },
});
