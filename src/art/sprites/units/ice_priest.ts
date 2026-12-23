/** Ice Priest (the Frostborn): a hermit of the ice, only lit eyes and a frosted beard showing in a long bent hood, a white fox on his shoulder, a crook hung with icicles. */
import { frostborn } from '../kit/frostborn';

export const icePriest = frostborn({
  unit: 'ice_priest',
  body: 'seer',
  weapon: 'crook',
  style: 'spell',
  face: 'shadowed',
  beard: 'long',
  gear: 'frosthood',
  chest: 'robe',
  team: 'robe',
  back: 'pelt',
  stoop: 2,
  trinkets: ['fox'],
  colours: {
    fur: 'snow',
    armour: 'snow',
    trim: 'frost',
    hair: 'hairGrey',
    headwear: 'snow',
    legs: 'stone',
    litEyes: true,
  },
});
