/** Risen Archer (barrow): old grey bones with a bow of bone. */
import { undead } from '../kit/undead';

export const risenArcher = undead({
  unit: 'risen_archer',
  body: 'skeleton',
  weapon: 'bonebow',
  face: 'jawless',
  gear: 'helm',
  style: 'shoot',
  team: 'sash',
  colours: {
    garb: 'grave',
    trim: 'grave',
    headwear: 'umber',
    haft: 'linen',
    bone: 'stone',
  },
});
