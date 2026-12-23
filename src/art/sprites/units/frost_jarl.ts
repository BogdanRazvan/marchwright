/** The Frost Jarl (the Frostborn): act 3's boss, twice a human's size: blue skinned, black iron and mammoth tusks on his head, a ridge of ice, ice on his shoulders, a greataxe of ice. */
import { frostborn } from '../kit/frostborn';

export const frostJarl = frostborn({
  unit: 'frost_jarl',
  body: 'warrior',
  weapon: 'iceaxe',
  style: 'melee',
  face: 'man',
  beard: 'braided',
  gear: 'jarlhelm',
  chest: 'mail',
  team: 'kilt',
  back: 'cloak',
  bulk: 3,
  stoop: 3,
  tall: -3,
  restAngle: 40,
  ice: 3,
  scale: 2,
  colours: {
    fur: 'snow',
    armour: 'darkSteel',
    trim: 'gold',
    hair: 'hairGrey',
    skin: 'skinFrost',
    headwear: 'darkSteel',
    litEyes: true,
  },
});
