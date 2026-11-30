/** Priest (templars): crimson skullcap, bald and gaunt with big ears, a linen robe and a book; he casts from his bare hand. */
import { humanoid } from '../kit/humanoid';

export const priest = humanoid({
  unit: 'priest',
  build: 'robe',
  weapon: 'hand',
  offhand: 'book',
  style: 'spell',
  head: `
    ...eeeee....
    ..efffffg...
    .efffffffg..
    .kkgggggggk.
    kkklllllllll
    klmklmmmmlll
    mlmmllllolll
    .mmklllllllll
    ..mklllllllm
    ..mkllllmmm.
    ...mmlllll..
    ....mmmmm...
  `,
  colours: {
    armour: 'linen',
    legs: 'linen',
    feet: 'leather',
    garb: 'linen',
    trim: 'crimson',
    skin: 'skinLight',
    hair: 'skinLight',
    headwear: 'crimson',
    heapHead: 'crimson',
  },
});
