/** Priest (templars): crimson skullcap, bald and gaunt with big ears, a linen robe, wand and open book. */
import { humanoid } from '../kit/humanoid';

export const priest = humanoid({
  unit: 'priest',
  build: 'robe',
  weapon: 'wand',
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
