/** Banshee (barrow): a wailing ghost, hair streaming, a scythe in both hands. */
import { undead } from '../kit/undead';

export const banshee = undead({
  unit: 'banshee',
  body: 'ghost',
  weapon: 'scythe',
  face: 'wail',
  gear: 'hair',
  style: 'melee',
  team: 'sash',
  colours: {
    garb: 'spectre',
    trim: 'grave',
    bone: 'linen',
  },
});
