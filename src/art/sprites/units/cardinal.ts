/** Cardinal (templars): a tall crimson mitre trimmed in gold, white hair and a heavy jaw, crimson robe and a book; he casts from his bare hand. */
import { humanoid } from '../kit/humanoid';

export const cardinal = humanoid({
  unit: 'cardinal',
  build: 'robe',
  weapon: 'hand',
  offhand: 'book',
  style: 'spell',
  head: `
    .....ee.....
    ....effg....
    ...efGffg...
    ...efGGfg...
    ..effGffng..
    ..effGfffg..
    ..eGGGGGGGg.
    ..ghhkkkkkg.
    .hhhkllllll.
    .hikllmmmmlll
    .hikllllolll.
    .iiklllllllll
    .imkllllllllm
    ..mklllmmmml.
    ..mmmlllllm..
    ...mmmmmmm...
  `,
  colours: {
    armour: 'crimson',
    legs: 'crimson',
    feet: 'leather',
    garb: 'crimson',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'crimson',
    heapHead: 'crimson',
  },
});
