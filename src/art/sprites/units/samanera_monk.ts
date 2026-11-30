/** Samanera Monk (empire): a young novice, shaved head and big ears, saffron robe, a bo staff. */
import { humanoid } from '../kit/humanoid';

export const samaneraMonk = humanoid({
  unit: 'samanera_monk',
  build: 'robe',
  weapon: 'bo',
  style: 'melee',
  head: `
    ....hhhhh...
    ..hhkkkkkh..
    .hkkkkkkkkh.
    .kkllllllll.
    lklllmmmmlll
    mmkllllolll.
    mmklllllllll
    .mkllllllm..
    ..mlmmmmll..
    ...mmllll...
    ....mmmm....
  `,
  colours: {
    armour: 'saffron',
    legs: 'saffron',
    feet: 'leather',
    garb: 'saffron',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairDark',
    heapHead: 'skinLight',
  },
});
