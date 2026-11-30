/** Bhikkhu Monk (empire): bald, big ears, a scar and a strong jaw, saffron robes and beads, a knife in each hand. */
import { humanoid } from '../kit/humanoid';

export const bhikkhuMonk = humanoid({
  unit: 'bhikkhu_monk',
  build: 'light',
  weapon: 'dagger',
  offhand: 'dagger',
  style: 'melee',
  head: `
    ....kkkkk...
    ..kkkkkkkkl.
    .kkkkklllll.
    .kklllmllll.
    lklllmlmmmml
    mmklllllolll
    mmkllllllllll
    .mklllllllm.
    .mklmmmmmlm.
    ..mmlllllm..
    ...mmmmmm...
  `,
  colours: {
    armour: 'saffron',
    legs: 'saffron',
    feet: 'leather',
    garb: 'saffron',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    heapHead: 'skinTan',
  },
});
