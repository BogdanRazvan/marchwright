/** Ice Priest (the Frostborn): a tall white hood lined in the side's colour, a frosted beard, a snow robe, a staff of ice crystals. */
import { frostborn } from '../kit/frostborn';

export const icePriest = frostborn({
  unit: 'ice_priest',
  body: 'seer',
  weapon: 'icestaff',
  style: 'spell',
  face: 'man',
  beard: 'long',
  gear: 'frosthood',
  chest: 'robe',
  team: 'kilt',
  back: 'pelt',
  trinkets: ['tooled'],
  colours: {
    fur: 'snow',
    armour: 'snow',
    trim: 'frost',
    hair: 'hairGrey',
    headwear: 'snow',
    legs: 'stone',
  },
});
