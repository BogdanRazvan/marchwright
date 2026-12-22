/** Bone Bishop (barrow): a mitred skeleton, a skull staff and a stole. */
import { undead } from '../kit/undead';

export const boneBishop = undead({
  unit: 'bone_bishop',
  body: 'skeleton',
  weapon: 'skullstaff',
  face: 'skull',
  gear: 'mitre',
  style: 'spell',
  team: 'sash',
  robe: true,
  trinkets: ['stole'],
  colours: {
    garb: 'linen',
    trim: 'grave',
    headwear: 'linen',
  },
});
