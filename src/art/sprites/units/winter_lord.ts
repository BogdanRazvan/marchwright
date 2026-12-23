/** Winter Lord (the Frostborn): blue skinned, a ring of ice grown from his brow, a forked white beard, a dark robe frozen at the hem, a staff and a book of winter runes. */
import { frostborn } from '../kit/frostborn';

export const winterLord = frostborn({
  unit: 'winter_lord',
  body: 'seer',
  weapon: 'icestaff',
  offhand: 'book',
  style: 'spell',
  face: 'man',
  hair: 'old',
  beard: 'forked',
  gear: 'icecrown',
  chest: 'robe',
  team: 'robe',
  back: 'cloak',
  ice: 2,
  tall: 1,
  colours: {
    fur: 'snow',
    armour: 'darkSteel',
    trim: 'steel',
    hair: 'hairGrey',
    skin: 'skinFrost',
    headwear: 'steel',
    legs: 'stone',
    litEyes: true,
  },
});
