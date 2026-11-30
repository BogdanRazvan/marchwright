/** Paper Fox (empire, spec 0029): a white paper fox spirit, pointed ears, a long snout, glowing eyes, a red scarf and a claw in each hand. */
import { humanoid } from '../kit/humanoid';

export const shikigamiFox = humanoid({
  unit: 'shikigami_fox',
  build: 'light',
  weapon: 'dagger',
  offhand: 'dagger',
  style: 'melee',
  head: `
    ..i....i....
    ..hi..hi....
    ..hhhhhh....
    .hkllllllh..
    .kllllllll..
    .klllllKlll.
    .mklllllllll
    ..mklllllllm
    ...mkllllo..
    ....mmmm....
  `,
  colours: {
    armour: 'linen',
    legs: 'linen',
    feet: 'linen',
    garb: 'crimson',
    trim: 'crimson',
    skin: 'linen',
    hair: 'linen',
    heapHead: 'linen',
  },
});
