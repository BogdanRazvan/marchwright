/** Bone Archer (barrow): a tall skeleton in a feathered cap and an open jerkin, with a bone bow. */
import { undead } from '../kit/undead';

export const boneArcher = undead({
  unit: 'bone_archer',
  body: 'skeleton',
  weapon: 'bonebow',
  face: 'skull',
  gear: 'feather',
  style: 'shoot',
  team: 'sash',
  tall: 2,
  trinkets: ['quiver', 'jerkin'],
  colours: {
    garb: 'grave',
    trim: 'grave',
    armour: 'leather',
    headwear: 'grave',
    haft: 'linen',
  },
});
