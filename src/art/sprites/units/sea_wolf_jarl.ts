/** Sea Wolf Jarl (the Frostborn): an orca's head for a hood, a whale's ribs on his back, a long grey beard, a barbed trident. */
import { frostborn } from '../kit/frostborn';

export const seaWolfJarl = frostborn({
  unit: 'sea_wolf_jarl',
  body: 'warrior',
  weapon: 'trident',
  style: 'throw',
  face: 'man',
  beard: 'long',
  gear: 'orca',
  chest: 'mail',
  team: 'kilt',
  back: 'cloak',
  bulk: 2,
  trinkets: ['ribs', 'rope'],
  colours: {
    fur: 'horseDark',
    armour: 'darkSteel',
    trim: 'gold',
    hair: 'stone',
    headwear: 'darkSteel',
    litEyes: true,
  },
});
