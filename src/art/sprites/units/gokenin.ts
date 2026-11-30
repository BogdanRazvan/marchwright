/** Gokenin (empire): a dark kabuto, a mustache, a scar and a square jaw, lacquered plate, a sword in each hand and a cape. */
import { humanoid } from '../kit/humanoid';

export const gokenin = humanoid({
  unit: 'gokenin',
  build: 'plate',
  weapon: 'sword',
  offhand: 'sword',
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
    armour: 'darkSteel',
    legs: 'darkSteel',
    feet: 'darkSteel',
    garb: 'crimson',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
