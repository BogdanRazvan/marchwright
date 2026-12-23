/** Shieldmaiden (the Frostborn): an iron cap over a long fair braid, a mail skirt, a spear and a painted shield. */
import { frostborn } from '../kit/frostborn';

export const shieldmaiden = frostborn({
  unit: 'shieldmaiden',
  body: 'maiden',
  weapon: 'spear',
  offhand: 'shield',
  style: 'melee',
  face: 'woman',
  hair: 'braid',
  gear: 'cap',
  chest: 'mail',
  team: 'kilt',
  back: 'pelt',
  colours: {
    fur: 'umber',
    armour: 'darkSteel',
    trim: 'gold',
    hair: 'hairBlond',
    headwear: 'steel',
  },
});
