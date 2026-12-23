/** Fimbul King (the Frostborn): a frost giant's blood: a glacier for a crown, a beard of icicles, ice on his shoulders, a great staff of ice. */
import { frostborn } from '../kit/frostborn';

export const fimbulKing = frostborn({
  unit: 'fimbul_king',
  body: 'seer',
  weapon: 'kingstaff',
  style: 'spell',
  face: 'man',
  hair: 'old',
  beard: 'icicles',
  gear: 'spires',
  chest: 'robe',
  team: 'kilt',
  back: 'cloak',
  bulk: 2,
  ice: 3,
  trinkets: ['stole'],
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
