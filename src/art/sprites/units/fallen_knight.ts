/** Fallen Knight (barrow): a skeleton in half its plate, dragging a notched greatsword. */
import { undead } from '../kit/undead';

export const fallenKnight = undead({
  unit: 'fallen_knight',
  body: 'skeleton',
  weapon: 'gsword',
  face: 'skull',
  gear: 'helm',
  style: 'melee',
  team: 'sash',
  plate: 'broken',
  restAngle: 122,
  colours: {
    garb: 'grave',
    trim: 'grave',
    armour: 'umber',
    headwear: 'umber',
    blade: 'stone',
    eyes: 'ember',
  },
});
