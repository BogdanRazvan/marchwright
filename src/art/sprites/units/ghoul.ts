/** Ghoul (barrow): heavier and hungrier, bone spines through its back, longer claws. */
import { undead } from '../kit/undead';

export const ghoul = undead({
  unit: 'ghoul',
  body: 'rot',
  weapon: 'claws',
  face: 'rot',
  gear: 'spikes',
  style: 'melee',
  team: 'sash',
  bulk: 1.5,
  trinkets: ['spines'],
  colours: {
    garb: 'leather',
    trim: 'grave',
    flesh: 'grave',
  },
});
