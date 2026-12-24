/** The Pale Empress (barrow): a crowned lich queen in white, afloat, a skull staff in her hand. Twice a human's size. */
import { undead } from '../kit/undead';

export const paleEmpress = undead({
  unit: 'pale_empress',
  body: 'skeleton',
  weapon: 'skullstaff',
  face: 'skull',
  gear: 'cowlcrown',
  style: 'spell',
  team: 'cape',
  robe: true,
  cape: 'long',
  floats: true,
  tall: 2,
  trinkets: ['stole'],
  scale: 2,
  colours: { garb: 'linen', trim: 'spectre', headwear: 'linen', haft: 'linen', eyes: 'spectre' },
});
