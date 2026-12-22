/** Charnel Pontiff (barrow): the triple crown, a skull staff, the book of rites. */
import { undead } from '../kit/undead';

export const charnelPontiff = undead({
  unit: 'charnel_pontiff',
  body: 'skeleton',
  weapon: 'skullstaff',
  face: 'skull',
  gear: 'pontiff',
  style: 'spell',
  team: 'cape',
  robe: true,
  cape: 'long',
  offhand: 'book',
  trinkets: ['stole'],
  colours: {
    garb: 'grave',
    trim: 'gold',
    headwear: 'grave',
  },
});
