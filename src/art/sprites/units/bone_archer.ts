/** Bone Archer (barrow): a hooded skull, a bow, a grave green shroud. */
import { humanoid } from '../kit/humanoid';

export const boneArcher = humanoid({
  unit: 'bone_archer',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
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
    armour: 'stone',
    legs: 'stone',
    feet: 'umber',
    garb: 'grave',
    trim: 'grave',
    skin: 'linen',
    hair: 'stone',
    headwear: 'grave',
    heapHead: 'grave',
  },
});
