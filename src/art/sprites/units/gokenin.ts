/** Gokenin (empire): a dark kabuto, a mustache, a scar and a square jaw, red lacquered plate, a yari and a cape. */
import { humanoid } from '../kit/humanoid';

export const gokenin = humanoid({
  unit: 'gokenin',
  build: 'plate',
  weapon: 'spear',
  back: 'cape',
  style: 'melee',
  head: `
    ....eeee....
    ..efffffeg..
    .effffffffg.
    eeeeeeeeeegg
    gfhkkkkkkkgf
    gfkllllmmlgf
    .fklmlllolll
    ..kllllllllll
    ..klhhhhhlm.
    ..mllllllm..
    ...mmmmmm...
  `,
  colours: {
    armour: 'crimson',
    legs: 'night',
    feet: 'darkSteel',
    garb: 'crimson',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
