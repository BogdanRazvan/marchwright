/** Knight Brother (templars): an old man with a white beard to his belt, two tall frames of white feathers over his back, a lance, on a white horse in gilded plate, a horn on its brow. */
import { templar } from '../kit/templar';

export const knightBrother = templar({
  unit: 'knight_brother',
  body: 'knight',
  weapon: 'lance',
  style: 'melee',
  face: 'man',
  hair: 'white',
  beard: 'white',
  gear: 'circlet',
  team: 'surcoat',
  trinkets: ['feathers'],
  mount: { coat: 'horseGrey', mane: 'hairGrey', tack: 'barding' },
  colours: {
    garb: 'linen',
    armour: 'steel',
    trim: 'gold',
    hair: 'hairGrey',
    headwear: 'steel',
    blade: 'light',
  },
});
