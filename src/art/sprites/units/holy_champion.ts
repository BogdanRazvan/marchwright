/** Holy Champion (templars): gilded from crown to heel, a white beard to his belt, wings of holy light, a kite shield and a sword. */
import { templar } from '../kit/templar';

export const holyChampion = templar({
  unit: 'holy_champion',
  body: 'knight',
  weapon: 'sword',
  offhand: 'shield_kite',
  style: 'melee',
  face: 'man',
  hair: 'white',
  beard: 'white',
  gear: 'crown',
  team: 'surcoat',
  bulk: 2,
  trinkets: ['lightwings'],
  colours: {
    garb: 'linen',
    armour: 'gold',
    trim: 'trimTemplars',
    hair: 'hairGrey',
    headwear: 'gold',
  },
});
