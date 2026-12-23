/** Reaver (the Frostborn): a spectacle helm with a mail veil, a braided white beard, rime on his shoulder, a snow fur, axe and round shield. */
import { frostborn } from '../kit/frostborn';

export const reaver = frostborn({
  unit: 'reaver',
  body: 'warrior',
  weapon: 'axe',
  offhand: 'shield',
  style: 'melee',
  face: 'man',
  beard: 'braided',
  gear: 'spectacle',
  chest: 'mail',
  team: 'kilt',
  back: 'pelt',
  bulk: 1,
  ice: 1,
  colours: {
    fur: 'snow',
    armour: 'darkSteel',
    trim: 'gold',
    hair: 'hairGrey',
    headwear: 'steel',
    litEyes: true,
  },
});
