/** Rune Carver (the Frostborn): a shaved head inked with runes, a leather apron, bent under a rune stone, a rune staff. */
import { frostborn } from '../kit/frostborn';

export const runeCarver = frostborn({
  unit: 'rune_carver',
  body: 'seer',
  weapon: 'runestaff',
  style: 'spell',
  face: 'man',
  beard: 'goatee',
  chest: 'robe',
  team: 'robe',
  back: 'pelt',
  stoop: 3,
  tall: -1,
  paint: 'runes',
  trinkets: ['slab', 'apron'],
  colours: {
    fur: 'umber',
    armour: 'stone',
    trim: 'darkSteel',
    hair: 'hairBlond',
    legs: 'stone',
  },
});
