/** Risen Archer (barrow): old grey bones with a bow of bone. */
import { undead } from '../kit/undead';

export const risenArcher = undead({
  unit: 'risen_archer',
  body: 'skeleton',
  weapon: 'bonebow',
  face: 'jawless',
  gear: 'bandage',
  style: 'shoot',
  team: 'sash',
  stoop: 2,
  trinkets: ['jerkin'],
  colours: {
    garb: 'grave',
    trim: 'grave',
    armour: 'grave',
    haft: 'linen',
    bone: 'stone',
  },
});
