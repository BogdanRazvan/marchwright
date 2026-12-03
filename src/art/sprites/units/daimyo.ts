/** Daimyo (empire): a black kabuto with a gold crest, a red menpo and forked beard, lacquered plate, a longbow, a yari slung on his back and a cape. */
import { humanoid } from '../kit/humanoid';

export const daimyo = humanoid({
  unit: 'daimyo',
  build: 'plate',
  weapon: 'bow',
  back: 'cape',
  slung: 'spear',
  bowLength: 38,
  style: 'shoot',
  head: `
    ..Y.....Y...
    ..YZ...ZY...
    ...YeeeY....
    ..efffffg...
    .efffffffgg.
    eeeeeeeeeegg
    gfgkkkkkkgfg
    gfklllloloff
    .fGGGGGGGGf.
    .fGHHGHHGHf.
    ..GHHHHHHH..
    ...hh..hh...
    ...h....h...
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'darkSteel',
    feet: 'darkSteel',
    garb: 'crimson',
    trim: 'crimson',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
