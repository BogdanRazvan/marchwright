/** Brynhild (the Frostborn): a gold crown of ice and wings, silver hair, wings wider than she is tall, gold mail, a frost lit spear and a sun shield. */
import { frostborn } from '../kit/frostborn';

export const brynhild = frostborn({
  unit: 'brynhild',
  body: 'maiden',
  weapon: 'spear',
  offhand: 'shield',
  style: 'melee',
  face: 'woman',
  hair: 'flowing',
  gear: 'wingcrown',
  chest: 'mail',
  team: 'kilt',
  back: 'greatwings',
  tall: 1,
  colours: {
    fur: 'snow',
    armour: 'gold',
    trim: 'gold',
    hair: 'hairGrey',
    headwear: 'gold',
    blade: 'frost',
    litEyes: true,
  },
});
