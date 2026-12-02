/** Bone Collector (barrow): a hooded skull, a spade, bones strung at the belt. */
import { humanoid } from '../kit/humanoid';

export const boneCollector = humanoid({
  unit: 'bone_collector',
  build: 'robe',
  weapon: 'staff',
  offhand: 'book',
  style: 'spell',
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
