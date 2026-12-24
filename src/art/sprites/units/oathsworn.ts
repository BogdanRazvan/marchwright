/** Oathsworn (templars): long fair hair under a nasal helm, vows on parchment pinned to a crimson surcoat, a banner on his back, sword and shield. */
import { templar } from '../kit/templar';

export const oathsworn = templar({
  unit: 'oathsworn',
  body: 'knight',
  weapon: 'sword',
  offhand: 'shield_badge',
  style: 'melee',
  face: 'youth',
  hair: 'long',
  gear: 'nasal',
  team: 'cape',
  trinkets: ['banner', 'oaths'],
  colours: { garb: 'crimson', armour: 'steel', trim: 'trimTemplars', hair: 'hairBlond', headwear: 'steel' },
});
