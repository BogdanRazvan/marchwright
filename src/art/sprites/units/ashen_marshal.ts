/**
 * The Ashen Marshal (templars, legendary): a skull behind an iron mask under a black iron crown,
 * ember eyes, bright templar steel over dark iron with templar gold trim, a greatsword and cape. Twice
 * a human's size. The bright plate keeps him a templar (spec 0035) and apart from the Iron Shogun's
 * dark iron and crimson.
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
    armour: 'steel',
    legs: 'steel',
    feet: 'darkSteel',
    garb: 'darkSteel',
    trim: 'trimTemplars',
    skin: 'linen',
    hair: 'darkSteel',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
