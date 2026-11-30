/** Crusader (templars): gilded great helm, plate and linen tabard, a two-handed greatsword and cape. */
import { humanoid } from '../kit/humanoid';

export const crusader = humanoid({
  unit: 'crusader',
  build: 'plate',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: `
    ...eeeeee...
    ..efffffffg.
    .efffffffffg
    .effffffffgg
    effffffffffg
    effffoooooog
    efffffffgffg
    effffffgggfg
    efffffffgffn
    .gfffffffffn
    .ggffffffgn.
    ..gnnnnnnn..
  `,
  colours: {
    armour: 'steel',
    legs: 'steel',
    feet: 'steel',
    garb: 'linen',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairBrown',
    headwear: 'gold',
    heapHead: 'gold',
  },
});
