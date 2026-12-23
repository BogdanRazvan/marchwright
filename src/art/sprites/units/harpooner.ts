/** Harpooner (the Frostborn): a sealskin parka with a thick fur hood, a barbed harpoon and its line coiled at the hip. */
import { frostborn } from '../kit/frostborn';

export const harpooner = frostborn({
  unit: 'harpooner',
  body: 'warrior',
  weapon: 'harpoon',
  style: 'throw',
  face: 'man',
  beard: 'stubble',
  gear: 'parka',
  chest: 'leather',
  team: 'tunic',
  back: 'pelt',
  trinkets: ['rope'],
  tall: -1,
  colours: {
    fur: 'linen',
    armour: 'leather',
    trim: 'darkSteel',
    hair: 'hairDark',
    legs: 'umber',
  },
});
