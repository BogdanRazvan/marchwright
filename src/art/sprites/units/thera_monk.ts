/** Thera Monk (empire): an elder with a third eye open, a white beard to his belt, a ring of great beads turning about him, a moon spade. */
import { dynasty } from '../kit/dynasty';

export const theraMonk = dynasty({
  unit: 'thera_monk',
  body: 'robe',
  weapon: 'spade',
  style: 'melee',
  face: 'elder',
  beard: 'long',
  gear: 'thirdeye',
  team: 'shawl',
  bulk: 1,
  tall: 1,
  trinkets: ['beadring'],
  colours: { garb: 'rust', trim: 'gold', skin: 'skinDark', hair: 'hairGrey' },
});
