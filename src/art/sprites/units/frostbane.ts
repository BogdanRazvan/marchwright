/** Frostbane (the Frostborn): blue skinned, horns and shoulders of ice, a beard of icicles, a greataxe with a blade of clear ice. */
import { frostborn } from '../kit/frostborn';

export const frostbane = frostborn({
  unit: 'frostbane',
  body: 'warrior',
  weapon: 'iceaxe',
  style: 'melee',
  face: 'man',
  beard: 'icicles',
  gear: 'icehorns',
  chest: 'bare',
  team: 'kilt',
  back: 'cloak',
  bulk: 2,
  ice: 3,
  colours: {
    fur: 'snow',
    armour: 'darkSteel',
    trim: 'steel',
    hair: 'hairGrey',
    skin: 'skinFrost',
    headwear: 'darkSteel',
    litEyes: true,
  },
});
