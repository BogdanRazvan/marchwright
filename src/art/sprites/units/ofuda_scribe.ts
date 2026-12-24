/** Ofuda Scribe (empire): an apprentice with a chest of scrolls on his back, a charm in his headband, a brush as tall as he is. */
import { dynasty } from '../kit/dynasty';

export const ofudaScribe = dynasty({
  unit: 'ofuda_scribe',
  body: 'robe',
  weapon: 'brush',
  style: 'throw',
  flight: 'charm',
  face: 'youth',
  gear: 'band',
  team: 'robe',
  trinkets: ['scrolls'],
  colours: { garb: 'stone', trim: 'trimEmpire', skin: 'skinLight' },
});
