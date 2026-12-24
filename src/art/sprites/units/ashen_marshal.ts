/** The Ashen Marshal (templars, legendary): bare bone under a crown of black iron, embers in his sockets, templar steel gone to ash, a burning greatsword and a smouldering cape. Twice a human's size. */
import { templar } from '../kit/templar';

export const ashenMarshal = templar({
  unit: 'ashen_marshal',
  body: 'knight',
  weapon: 'gsword',
  style: 'melee',
  face: 'skull',
  gear: 'ironcrown',
  team: 'cape',
  back: 'cape',
  bulk: 3,
  tall: -4,
  trinkets: ['spikes', 'embers'],
  scale: 2,
  colours: {
    garb: 'darkSteel',
    armour: 'steel',
    trim: 'trimTemplars',
    headwear: 'darkSteel',
    blade: 'ember',
  },
});
