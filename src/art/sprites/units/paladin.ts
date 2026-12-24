/** Paladin (templars): bright bare plate, a gold circlet on dark hair, a goatee, a ring of light behind his head, a cape and a shining sword. */
import { templar } from '../kit/templar';

export const paladin = templar({
  unit: 'paladin',
  body: 'knight',
  weapon: 'sword',
  offhand: 'shield_badge',
  style: 'melee',
  face: 'man',
  beard: 'goatee',
  hair: 'short',
  gear: 'circlet',
  team: 'cape',
  back: 'cape',
  bulk: 1,
  trinkets: ['gorget', 'halo'],
  colours: {
    garb: 'steel',
    armour: 'steel',
    trim: 'gold',
    hair: 'hairDark',
    headwear: 'steel',
    blade: 'light',
  },
});
