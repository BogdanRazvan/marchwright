/**
 * Genin (empire): hooded and masked, all in black (no team tabard), a straight
 * blade. Rebuilt on the shared kit (spec 0027) like the rest of the Eastern Dynasty, in place of the
 * hand drawn pilot of spec 0026, so his head, body and limbs match the others in size and motion.
 */
import { humanoid } from './kit/humanoid';

export const genin = humanoid({
  unit: 'genin',
  build: 'light',
  weapon: 'sword',
  style: 'melee',
  head: `
    ....eeeee...
    ..eefffffg..
    .efffffffffg
    .effkkkkkkfg
    effkllolloog
    effGGGGGGGGg
    .ffGHHHHHHHg
    .ffGHHHHHHf.
    ..gGIIIIIIg.
    ...gggggg...
  `,
  colours: {
    armour: 'night',
    legs: 'night',
    feet: 'night',
    garb: 'night',
    trim: 'night',
    tabard: 'night',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'night',
    heapHead: 'night',
  },
});
