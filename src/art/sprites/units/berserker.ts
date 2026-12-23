/** Berserker (the Frostborn): a red mohawk, blue war paint on bare skin, bent for the charge, two hand axes and more on his back. */
import { frostborn } from '../kit/frostborn';

export const berserker = frostborn({
  unit: 'berserker',
  body: 'warrior',
  weapon: 'axe',
  offhand: 'axe',
  style: 'melee',
  face: 'man',
  hair: 'mohawk',
  beard: 'bushy',
  chest: 'bare',
  team: 'kilt',
  back: 'pelt',
  bulk: 1,
  stoop: 4,
  paint: 'stripes',
  trinkets: ['axes', 'teeth'],
  colours: {
    fur: 'stone',
    armour: 'leather',
    trim: 'darkSteel',
    hair: 'rust',
    skin: 'skinTan',
  },
});
