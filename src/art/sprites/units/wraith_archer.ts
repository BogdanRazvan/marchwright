/** Wraith Archer (barrow): an archer with no legs left, crowned in iron, a bow of pale bone. */
import { undead } from '../kit/undead';

export const wraithArcher = undead({
  unit: 'wraith_archer',
  body: 'ghost',
  weapon: 'bonebow',
  face: 'skull',
  gear: 'ironcrown',
  style: 'shoot',
  team: 'cape',
  cape: 'ragged',
  colours: {
    garb: 'stone',
    trim: 'grave',
    bone: 'spectre',
    headwear: 'darkSteel',
    haft: 'linen',
  },
});
