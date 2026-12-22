/** Lich (barrow): a violet cowl, a skull staff, a torn robe and cape. */
import { undead } from '../kit/undead';

export const lich = undead({
  unit: 'lich',
  body: 'skeleton',
  weapon: 'skullstaff',
  face: 'jawless',
  gear: 'hood',
  style: 'spell',
  team: 'sash',
  robe: true,
  cape: 'ragged',
  colours: {
    garb: 'trimMages',
    trim: 'grave',
  },
});
