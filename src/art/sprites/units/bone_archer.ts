/** Bone Archer (barrow): a hooded skeleton with a bow of bone. */
import { undead } from '../kit/undead';

export const boneArcher = undead({
  unit: 'bone_archer',
  body: 'skeleton',
  weapon: 'bonebow',
  face: 'skull',
  gear: 'hood',
  style: 'shoot',
  team: 'sash',
  trinkets: ['quiver'],
  colours: {
    garb: 'grave',
    trim: 'grave',
    haft: 'linen',
  },
});
