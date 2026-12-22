/** Ghast (barrow): a hulking corpse crowned with its own bones, grave rags on its back. */
import { undead } from '../kit/undead';

export const ghast = undead({
  unit: 'ghast',
  body: 'rot',
  weapon: 'claws',
  face: 'rot',
  gear: 'ironcrown',
  style: 'melee',
  team: 'sash',
  bulk: 3,
  trinkets: ['spines', 'boils'],
  cape: 'ragged',
  colours: {
    garb: 'grave',
    trim: 'grave',
    flesh: 'stone',
    headwear: 'linen',
    eyes: 'ember',
  },
});
