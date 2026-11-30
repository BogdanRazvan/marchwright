/** Ofuda Scribe (empire, spec 0029): short black hair under a white headband, a white robe with red trim, a brush and an open book of talismans. */
import { humanoid } from '../kit/humanoid';

export const ofudaScribe = humanoid({
  unit: 'ofuda_scribe',
  build: 'robe',
  weapon: 'wand',
  offhand: 'book',
  style: 'throw',
  head: `
    ....hhhh....
    ...hhiiihh..
    ..eeeeeeeeg.
    ..hfffffffg.
    ..hikllllll.
    .hkllmmmmlll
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
    garb: 'linen',
    trim: 'trimEmpire',
    skin: 'skinLight',
    hair: 'hairDark',
    headwear: 'linen',
    heapHead: 'hairDark',
  },
});
