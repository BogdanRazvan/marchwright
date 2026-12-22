/** Risen Minion (barrow): old grey bones and a rusted sickle, called up for one fight. */
import { undead } from '../kit/undead';

export const risenMinion = undead({
  unit: 'risen_minion',
  body: 'skeleton',
  weapon: 'sickle',
  face: 'jawless',
  style: 'melee',
  team: 'sash',
  stoop: 5,
  tall: -2,
  trinkets: ['arrows'],
  colours: {
    garb: 'grave',
    trim: 'grave',
    blade: 'rust',
    bone: 'stone',
  },
});
