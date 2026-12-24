/** Bhikkhu Monk (empire): bare chested, six marks burned on his crown, beads like plums, a butterfly knife in each hand. */
import { dynasty } from '../kit/dynasty';

export const bhikkhuMonk = dynasty({
  unit: 'bhikkhu_monk',
  body: 'monk',
  weapon: 'knife',
  pair: true,
  style: 'melee',
  face: 'proud',
  gear: 'ears',
  team: 'shawl',
  bulk: 1.4,
  trinkets: ['greatbeads'],
  colours: { garb: 'saffron', trim: 'gold', legs: 'rust' },
});
