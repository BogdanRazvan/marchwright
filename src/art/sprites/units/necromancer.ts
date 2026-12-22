/** Necromancer (barrow): a wide hat over a bare skull, a skull staff, a leather robe. */
import { undead } from '../kit/undead';

export const necromancer = undead({
  unit: 'necromancer',
  body: 'skeleton',
  weapon: 'skullstaff',
  face: 'skull',
  gear: 'widehat',
  style: 'spell',
  team: 'sash',
  robe: true,
  colours: {
    garb: 'leather',
    trim: 'grave',
    headwear: 'leather',
  },
});
