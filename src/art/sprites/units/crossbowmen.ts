/** Crossbowmen (templars): a war hat, a goatee, half plate, and a pavise as tall as his body on his back. */
import { templar } from '../kit/templar';

export const crossbowmen = templar({
  unit: 'crossbowmen',
  body: 'knight',
  weapon: 'xbow',
  style: 'shoot',
  face: 'man',
  beard: 'goatee',
  gear: 'kettle',
  team: 'surcoat',
  trinkets: ['pavise'],
  colours: {
    garb: 'crimson',
    armour: 'steel',
    trim: 'gold',
    hair: 'hairDark',
    skin: 'skinTan',
    headwear: 'steel',
  },
});
