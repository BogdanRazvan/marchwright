/** Plague Lord (barrow): a bloated lord in an iron crown, a long rotting cape. */
import { undead } from '../kit/undead';

export const plagueLord = undead({
  unit: 'plague_lord',
  body: 'rot',
  weapon: 'censer',
  face: 'rot',
  gear: 'cowlcrown',
  style: 'spell',
  team: 'cape',
  bulk: 3,
  trinkets: ['boils'],
  cape: 'long',
  colours: {
    garb: 'leather',
    trim: 'grave',
  },
});
