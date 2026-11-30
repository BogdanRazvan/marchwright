/** Crossbowmen (templars): a brimmed steel helm, goatee and square jaw, plate over a tabard, crossbow. */
import { humanoid } from '../kit/humanoid';

export const crossbowmen = humanoid({
  unit: 'crossbowmen',
  build: 'plate',
  weapon: 'xbow',
  style: 'shoot',
  head: `
    ....eeeeee....
    ...efffffffg..
    ..efffffffffg.
    ..effffffffgg.
    .eeeeeeeeeeeeg
    .ggggggggggggn
    ...hkkkkkkkl..
    ...kllllllll..
    ...kllmmlollo.
    ...kllllllllll
    ...mlllhhhhlm.
    ...mllhiihll..
    ....mmhiihm...
  `,
  colours: {
    armour: 'steel',
    legs: 'umber',
    feet: 'leather',
    garb: 'crimson',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'steel',
    heapHead: 'steel',
  },
});
