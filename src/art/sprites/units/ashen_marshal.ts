/**
 * The Ashen Marshal (templars, legendary): a skull behind an iron mask under a black iron crown,
 * ember eyes, ash-pale spiked plate over dark iron, a greatsword and cape. Twice a human's size. The
 * pale plate keeps him apart from the Iron Shogun's dark iron and crimson.
 */
import { humanoid } from '../kit/humanoid';

export const ashenMarshal = humanoid({
  unit: 'ashen_marshal',
  build: 'plate',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  scale: 2,
  head: `
    e..e..e..e..
    ef.ef.ef.ef.
    effeffeffefg
    gggggggggggg
    .effffffffg.
    effffffffffg
    eff.KK.fKKfg
    effOOOfffOOg
    efffffffffng
    effgfgfgfgng
    .effffffffn.
    ..gfffffffn.
    ...gnnnnnn..
  `,
  colours: {
    armour: 'hairGrey',
    legs: 'hairGrey',
    feet: 'darkSteel',
    garb: 'darkSteel',
    trim: 'ember',
    skin: 'linen',
    hair: 'darkSteel',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
