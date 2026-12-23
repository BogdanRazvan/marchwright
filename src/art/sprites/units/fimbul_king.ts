/** Fimbul King (the Frostborn): a frost giant rising out of a glacier: a crown of ice spires, a beard like an ice fall, ice on both shoulders, a great staff of ice. */
import { frostborn } from '../kit/frostborn';

export const fimbulKing = frostborn({
  unit: 'fimbul_king',
  body: 'seer',
  weapon: 'kingstaff',
  style: 'spell',
  face: 'man',
  hair: 'old',
  beard: 'glacier',
  gear: 'spires',
  chest: 'robe',
  team: 'robe',
  back: 'cloak',
  bulk: 3,
  ice: 3,
  trinkets: ['floe'],
  colours: {
    fur: 'snow',
    armour: 'darkSteel',
    trim: 'gold',
    hair: 'hairGrey',
    skin: 'skinFrost',
    headwear: 'gold',
    legs: 'stone',
    litEyes: true,
  },
});
