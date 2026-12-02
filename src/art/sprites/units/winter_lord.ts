/** Winter Lord (northmen): a circlet of rime on pale braids, a forked frost beard, rimed mail under an ice blue cloak, a staff and a book of winter runes. */
import { humanoid } from '../kit/humanoid';

export const winterLord = humanoid({
  unit: 'winter_lord',
  build: 'light',
  weapon: 'staff',
  offhand: 'book',
  back: 'pelt',
  style: 'spell',
  head: `
    ............
    ..nnnnnnnnn.
    .hhhhhhhhhhh
    .hkllllllkhh
    hhkllmmmmlhh
    hhkllolloolh
    hhkllllllllh
    hihhh.hhhhih
    hi.hh..hhh.i
    hi.hh..hhh.i
    .i.hh..hh..i
    ...hh..hh...
  `,
  colours: {
    armour: 'darkSteel',
    legs: 'leather',
    feet: 'leather',
    garb: 'frost',
    trim: 'frost',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'frost',
    heapHead: 'white',
  },
});
