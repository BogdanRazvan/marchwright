/** Stone Statue (empire): a monk carved in stone, hair in a bun, eyes aglow, a two-handed axe. */
import { humanoid } from '../kit/humanoid';

export const theraStatue = humanoid({
  unit: 'thera_statue',
  build: 'light',
  weapon: 'axe2h',
  style: 'melee',
  head: `
    ....hhh.....
    ...hhhhh....
    ..hkkkkkkk..
    .kkkkkkkkkl.
    .kklllllllll
    lklmmmmmmmml
    mmkllKllKlll
    mmklllllllll
    .mkllllllllm
    .mklmmmmmlm.
    ..mmllllllm.
    ...mmmmmmm..
  `,
  colours: {
    armour: 'stone',
    legs: 'stone',
    feet: 'stone',
    garb: 'stone',
    trim: 'stone',
    skin: 'stone',
    hair: 'stone',
    heapHead: 'stone',
  },
});
