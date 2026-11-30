/** Dao Initiate (empire, spec 0028): a young caster, black hair in a bun, a plain jade robe and a staff. */
import { humanoid } from '../kit/humanoid';

export const daoInitiate = humanoid({
  unit: 'dao_initiate',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: `
    .....hhh....
    ....hiiih...
    .....hih....
    ...hhhhhhh..
    ..hhiiiiihh.
    ..hikllllll.
    .hkllmmmmlll
    .mkllllolll.
    .mklllllllll
    ..mkllllllm.
    ...mlmmmmll.
    ....mmllll..
    .....mmmm...
  `,
  colours: {
    armour: 'jade',
    legs: 'jade',
    feet: 'leather',
    garb: 'jade',
    trim: 'night',
    skin: 'skinLight',
    hair: 'hairDark',
    heapHead: 'hairDark',
  },
});
