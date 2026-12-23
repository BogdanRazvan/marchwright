/** Raider (the Frostborn): a fair topknot and side braid, a wolf pelt over a painted tunic, hand axe and round shield. */
import { frostborn } from '../kit/frostborn';

export const raider = frostborn({
  unit: 'raider',
  body: 'warrior',
  weapon: 'axe',
  offhand: 'shield',
  style: 'melee',
  face: 'man',
  hair: 'topknot',
  beard: 'stubble',
  chest: 'mail',
  team: 'tunic',
  back: 'pelt',
  colours: {
    fur: 'umber',
    armour: 'darkSteel',
    trim: 'steel',
    hair: 'hairBlond',
  },
});
