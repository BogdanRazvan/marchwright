/** Death Knight (barrow): full rusted plate over bone, a scythe, a torn cape. */
import { undead } from '../kit/undead';

export const deathKnight = undead({
  unit: 'death_knight',
  body: 'skeleton',
  weapon: 'scythe',
  face: 'skull',
  gear: 'helm',
  style: 'melee',
  team: 'cape',
  plate: 'full',
  cape: 'ragged',
  colours: {
    garb: 'leather',
    trim: 'grave',
    armour: 'stone',
    headwear: 'stone',
    eyes: 'ember',
  },
});
