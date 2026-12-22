/** Deadeye (barrow): a bareheaded marksman, one brass lens over a dead socket. */
import { undead } from '../kit/undead';

export const deadeye = undead({
  unit: 'deadeye',
  body: 'skeleton',
  weapon: 'bonebow',
  face: 'goggles',
  style: 'shoot',
  team: 'cape',
  cape: 'ragged',
  trinkets: ['quiver'],
  colours: {
    garb: 'leather',
    trim: 'grave',
    haft: 'umber',
  },
});
