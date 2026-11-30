/** Foot Archer (templars): wide-brimmed hat, long dark hair and mustache, leather jerkin, bow and quiver. */
import { humanoid } from '../kit/humanoid';

export const footArcher = humanoid({
  unit: 'foot_archer',
  build: 'light',
  weapon: 'bow',
  back: 'quiver',
  style: 'shoot',
  head: `
    .....eeeee.....
    ....effffff....
    ...efffffffg...
    .eeeeeeeeeeeeg.
    eggggggggggggnn
    ...hhkkkkkk....
    ..hhkllllllk...
    ..hikllmmlll...
    ..hikllllolll..
    ..iikllllllll..
    ...ikmhhhhhm...
    ...ikllllllm...
    ....mmlllmm....
  `,
  colours: {
    armour: 'leather',
    legs: 'umber',
    feet: 'leather',
    garb: 'umber',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'hairDark',
    heapHead: 'hairDark',
  },
});
