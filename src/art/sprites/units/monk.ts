/** Monk (templars): tonsured round head with stubble, a brown robe, beads and a book. */
import { humanoid } from '../kit/humanoid';

export const monk = humanoid({
  unit: 'monk',
  build: 'robe',
  weapon: 'none',
  offhand: 'book',
  style: 'spell',
  head: `
    ...hhhhhh...
    ..hkkkkkkh..
    .hkkkkkkkkh.
    .hkklllllkl.
    hhkllllmmlll
    hiklllllolll
    iikllllllllll
    .iklllllllm.
    .mlmmmlmmml.
    ..mmllllmm..
    ...mmmmmm...
  `,
  colours: {
    armour: 'umber',
    legs: 'umber',
    feet: 'leather',
    garb: 'umber',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairBrown',
    heapHead: 'hairBrown',
  },
});
