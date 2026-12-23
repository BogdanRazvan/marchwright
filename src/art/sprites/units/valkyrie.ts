/** Valkyrie (the Frostborn): a winged helm, golden hair loose in the wind, great white wings, a spear and a painted shield. */
import { frostborn } from '../kit/frostborn';

export const valkyrie = frostborn({
  unit: 'valkyrie',
  body: 'maiden',
  weapon: 'spear',
  offhand: 'shield',
  style: 'melee',
  face: 'woman',
  hair: 'flowing',
  gear: 'winghelm',
  chest: 'mail',
  team: 'kilt',
  back: 'wings',
  tall: 1,
  colours: {
    fur: 'snow',
    armour: 'darkSteel',
    trim: 'steel',
    hair: 'hairBlond',
    headwear: 'steel',
  },
});
