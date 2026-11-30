/**
 * Ofuda Scribe (empire, spec 0029): black hair under a white headband, an apprentice's grey robe
 * with red trim (the white one comes with the Onmyōji), a brush and a book of talismans. Grey and
 * the bare black hair keep him apart from the Priest's white robe and red skullcap.
 */
import { humanoid } from '../kit/humanoid';

export const ofudaScribe = humanoid({
  unit: 'ofuda_scribe',
  build: 'robe',
  weapon: 'wand',
  offhand: 'book',
  style: 'throw',
  head: `
    ....ijjj....
    ...ijjjjji..
    ..eeeeeeeeg.
    ..jfffffffg.
    ..jjkllllll.
    .jkllmmmmlll
    .mkllllolll.
    .mklllllllll
    ..mkllllllm.
    ...mlmmmmll.
    ....mmllll..
  `,
  colours: {
    armour: 'crimson',
    legs: 'linen',
    feet: 'leather',
    garb: 'stone',
    trim: 'trimEmpire',
    skin: 'skinLight',
    hair: 'hairDark',
    headwear: 'linen',
    heapHead: 'hairDark',
  },
});
