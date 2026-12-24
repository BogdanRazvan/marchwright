/** Longbowmen (templars): a stout man in a deep green hood, a plaited red beard, a bow as tall as he is and a sheaf of arrows. */
import { templar } from '../kit/templar';

export const longbowmen = templar({
  unit: 'longbowmen',
  body: 'yeoman',
  weapon: 'longbow',
  style: 'shoot',
  face: 'man',
  beard: 'red',
  gear: 'greenhood',
  team: 'surcoat',
  back: 'quiver',
  bulk: 2,
  tall: -1,
  colours: { garb: 'moss', armour: 'leather', trim: 'gold', hair: 'rust', headwear: 'moss', legs: 'umber' },
});
