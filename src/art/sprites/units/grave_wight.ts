/** Grave Wight (barrow): a hooded skull, a rusted sword, a long grave cloak. */
import { humanoid } from '../kit/humanoid';

export const graveWight = humanoid({
  unit: 'grave_wight',
  build: 'robe',
  weapon: 'sword',
  back: 'cape',
  style: 'melee',
  head: `
    ...gggggg...
    ..gggggggg..
    .ggkkkkkkgg.
    .gklllllllg.
    .gkloolloolg
    .gklllllllg.
    .ggklmmlkgg.
    ..gkmlmlkg..
    ...gggggg...
  `,
  colours: {
    armour: 'umber',
    legs: 'umber',
    feet: 'umber',
    garb: 'grave',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'grave',
    heapHead: 'grave',
  },
});
