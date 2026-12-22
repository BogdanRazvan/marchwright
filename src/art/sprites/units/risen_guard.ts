/** Risen Guard (barrow): old grey bones behind a cracked shield and a spear. */
import { undead } from '../kit/undead';

export const risenGuard = undead({
  unit: 'risen_guard',
  body: 'skeleton',
  weapon: 'spear',
  face: 'skull',
  gear: 'helm',
  style: 'melee',
  team: 'sash',
  offhand: 'shield',
  colours: {
    garb: 'grave',
    trim: 'grave',
    bone: 'stone',
    headwear: 'darkSteel',
  },
});
