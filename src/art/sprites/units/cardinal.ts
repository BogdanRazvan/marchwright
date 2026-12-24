/** Cardinal (templars): a tall crimson mitre before a sunburst of holy light, a crimson cope, light in his bare hand and an open book. */
import { templar } from '../kit/templar';

export const cardinal = templar({
  unit: 'cardinal',
  body: 'cleric',
  weapon: 'hand',
  offhand: 'book',
  style: 'spell',
  face: 'man',
  beard: 'white',
  gear: 'mitre',
  team: 'panel',
  back: 'cape',
  bulk: 1,
  trinkets: ['sunburst', 'stole'],
  colours: {
    garb: 'crimson',
    armour: 'linen',
    trim: 'gold',
    hair: 'hairGrey',
    skin: 'skinTan',
    headwear: 'crimson',
  },
});
