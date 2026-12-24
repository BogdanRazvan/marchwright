/** Priest (templars): gaunt and tall in white, a crimson skullcap and stole, a processional cross of gold. */
import { templar } from '../kit/templar';

export const priest = templar({
  unit: 'priest',
  body: 'cleric',
  weapon: 'crossstaff',
  style: 'spell',
  face: 'gaunt',
  gear: 'skullcap',
  team: 'panel',
  tall: 2,
  trinkets: ['stole'],
  colours: { garb: 'linen', armour: 'linen', trim: 'trimTemplars', hair: 'hairGrey', headwear: 'crimson' },
});
