/** Keening Queen (barrow): the crowned reaper: a great scythe, a cape of rags. */
import { undead } from '../kit/undead';

export const keeningQueen = undead({
  unit: 'keening_queen',
  body: 'ghost',
  weapon: 'greatscythe',
  face: 'wail',
  gear: 'cowlcrown',
  style: 'melee',
  team: 'cape',
  cape: 'long',
  colours: {
    garb: 'grave',
    trim: 'grave',
    bone: 'spectre',
    haft: 'linen',
    eyes: 'ember',
  },
});
