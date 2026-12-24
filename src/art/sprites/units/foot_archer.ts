/** Foot Archer (templars): lean and dark, a feather in a wide hat, a moustache, a short bow. */
import { templar } from '../kit/templar';

export const footArcher = templar({
  unit: 'foot_archer',
  body: 'yeoman',
  weapon: 'bow',
  style: 'shoot',
  face: 'man',
  hair: 'short',
  beard: 'moustache',
  gear: 'featherhat',
  team: 'surcoat',
  back: 'quiver',
  tall: 1,
  colours: {
    garb: 'umber',
    armour: 'leather',
    trim: 'gold',
    hair: 'hairDark',
    skin: 'skinTan',
    headwear: 'umber',
    legs: 'umber',
  },
});
