/**
 * The Ashen Marshal (templars, legendary): a skull behind an iron mask under a black iron crown,
 * ember eyes, dark spiked plate, a greatsword and cape. Twice a human's size.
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
    armour: 'darkSteel',
    legs: 'darkSteel',
    feet: 'darkSteel',
    garb: 'darkSteel',
    trim: 'ember',
    skin: 'linen',
    hair: 'darkSteel',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
