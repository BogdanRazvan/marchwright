/** Bone Priest (barrow): a robed skeleton with a skull on a staff. */
import { undead } from '../kit/undead';

export const bonePriest = undead({
  unit: 'bone_priest',
  body: 'skeleton',
  weapon: 'skullstaff',
  face: 'skull',
  gear: 'coif',
  style: 'spell',
  team: 'sash',
  robe: true,
  colours: {
    garb: 'cloth',
    trim: 'grave',
  },
});
