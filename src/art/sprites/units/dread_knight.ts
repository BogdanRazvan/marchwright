/** Dread Knight (barrow): horned helm and black plate, a greatsword held high, a long cape. */
import { undead } from '../kit/undead';

export const dreadKnight = undead({
  unit: 'dread_knight',
  body: 'skeleton',
  weapon: 'gsword',
  face: 'skull',
  gear: 'horned',
  style: 'melee',
  team: 'cape',
  plate: 'full',
  cape: 'long',
  restAngle: 14,
  colours: {
    garb: 'grave',
    trim: 'grave',
    armour: 'darkSteel',
    headwear: 'darkSteel',
    eyes: 'ember',
  },
});
