/** Winter Lord (the Frostborn): tall and blue skinned, a high fan of ice behind his head, a trimmed white beard, a black robe with silver edges, a snowflake staff and a book of winter runes open in the air. */
import { frostborn } from '../kit/frostborn';

export const winterLord = frostborn({
  unit: 'winter_lord',
  body: 'seer',
  weapon: 'flakestaff',
  offhand: 'book',
  style: 'spell',
  face: 'man',
  beard: 'pointed',
  gear: 'circlet',
  chest: 'robe',
  team: 'kilt',
  back: 'cloak',
  tall: 3,
  trinkets: ['collar', 'stole'],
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
