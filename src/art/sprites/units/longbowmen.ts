/** Longbowmen (templars): green hood, braided red hair and full beard, leather and a longbow. */
import { humanoid } from '../kit/humanoid';

export const longbowmen = humanoid({
  unit: 'longbowmen',
  build: 'light',
  weapon: 'bow',
  back: 'quiver',
  style: 'shoot',
  bowLength: 38,
  head: `
    ....eeeeee...
    ..eeffffffg..
    .efffffffffg.
    .effffkkkkfg.
    efffkkllllkg.
    effkllmmmmll.
    efkklllollol.
    effklllllllll
    effhhhhhhhhl.
    .fhhhihhhhhh.
    .ghihhhhhhhh.
    .ghhiihhhhh..
    ..gijiihhhi..
    ...gjjiiii...
  `,
  colours: {
    armour: 'leather',
    legs: 'moss',
    feet: 'leather',
    garb: 'moss',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairBrown',
    headwear: 'moss',
    heapHead: 'moss',
  },
});
