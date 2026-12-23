/** Whaler (the Frostborn): a barrel of a man in a knitted hat with a bobble, a huge black beard, a string of teeth, a barbed harpoon and its line. */
import { frostborn } from '../kit/frostborn';

export const whaler = frostborn({
  unit: 'whaler',
  body: 'warrior',
  weapon: 'harpoon',
  style: 'throw',
  face: 'man',
  beard: 'bushy',
  gear: 'woolhat',
  chest: 'leather',
  team: 'kilt',
  back: 'pelt',
  bulk: 3,
  trinkets: ['rope', 'teeth'],
  colours: {
    fur: 'stone',
    armour: 'umber',
    trim: 'steel',
    hair: 'hairDark',
    skin: 'skinTan',
  },
});
