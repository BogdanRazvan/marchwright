/** Scout (templars): a mail coif round a hollow face, a short cloak, a horn at his hip and a spear, on a chestnut horse. */
import { templar } from '../kit/templar';

export const scout = templar({
  unit: 'scout',
  body: 'yeoman',
  weapon: 'spear',
  style: 'melee',
  face: 'gaunt',
  beard: 'stubble',
  gear: 'coif',
  team: 'cape',
  back: 'cloak',
  trinkets: ['horn'],
  mount: { coat: 'horseChestnut', mane: 'horseDark', tack: 'blanket' },
  colours: {
    garb: 'crimson',
    armour: 'steel',
    trim: 'gold',
    hair: 'hairDark',
    skin: 'skinTan',
    headwear: 'steel',
    legs: 'umber',
  },
});
