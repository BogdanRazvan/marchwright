/** Plague Bearer (barrow): a hooded corpse swinging a smoking censer. */
import { undead } from '../kit/undead';

export const plagueBearer = undead({
  unit: 'plague_bearer',
  body: 'rot',
  weapon: 'censer',
  face: 'beak',
  gear: 'brim',
  style: 'spell',
  team: 'sash',
  bulk: 0,
  colours: {
    garb: 'wood',
    trim: 'grave',
    headwear: 'umber',
  },
});
