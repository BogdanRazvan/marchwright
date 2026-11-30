/** Squire (templars): a young, round-faced recruit in plate and a linen tabard, sword and round shield. */
import { humanoid } from '../kit/humanoid';

export const squire = humanoid({
  unit: 'squire',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  head: `
    ...hhhhhh...
    ..hhhhhhhhi.
    .hhhhhhhhhii
    .hiihkkkkkhi
    hiikkllllllk
    hiklllmmmlll
    iiklllllolll
    .iklllllollll
    .mkllllllllm
    ..mlllllmmll
    ..mmllllllm.
    ...mmmmmmm..
  `,
  colours: {
    armour: 'steel',
    legs: 'steel',
    feet: 'steel',
    garb: 'linen',
    trim: 'trimTemplars',
    skin: 'skinLight',
    hair: 'hairBrown',
    heapHead: 'hairBrown',
  },
});
