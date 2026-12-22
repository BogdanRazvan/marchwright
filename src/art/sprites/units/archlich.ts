/** Archlich (barrow): the crowned lich, afloat over the ground, chained in gold. */
import { undead } from '../kit/undead';

export const archlich = undead({
  unit: 'archlich',
  body: 'skeleton',
  weapon: 'skullstaff',
  face: 'skull',
  gear: 'cowlcrown',
  style: 'spell',
  team: 'cape',
  robe: true,
  cape: 'long',
  floats: true,
  offhand: 'book',
  trinkets: ['chains'],
  colours: {
    garb: 'trimMages',
    trim: 'grave',
    haft: 'linen',
  },
});
