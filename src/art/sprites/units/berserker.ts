/** Berserker (northmen): a red mohawk, braided beard and blue war paint, bare chested under a grey wolf pelt, two hand axes. */
import { humanoid } from '../kit/humanoid';

export const berserker = humanoid({
  unit: 'berserker',
  build: 'light',
  weapon: 'axe',
  offhand: 'axe',
  back: 'pelt',
  style: 'melee',
  head: `
    .....hhhh....
    ....hhhhhi...
    ....hhhhhi...
    ..kkkhhhhkk..
    .kkllllllllk.
    .kllnnnnnnl..
    .kklllolloll.
    .kkllllllllll
    ..khhhhhhhhl.
    ..ihhhihhhh..
    ...jhhihhhi..
    ....jhhihh...
    .....jjii....
  `,
  colours: {
    armour: 'skinTan',
    legs: 'leather',
    feet: 'leather',
    // A grey wolf pelt.
    garb: 'stone',
    trim: 'darkSteel',
    skin: 'skinTan',
    hair: 'rust',
    // War paint across the eyes.
    headwear: 'frost',
    heapHead: 'rust',
  },
});
