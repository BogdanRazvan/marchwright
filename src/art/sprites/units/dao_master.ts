/** Dao Master (empire): white hair and beard to the belt under a gold phoenix, the two halves of the world turning behind him, a dragon staff. */
import { dynasty } from '../kit/dynasty';

export const daoMaster = dynasty({
  unit: 'dao_master',
  body: 'robe',
  weapon: 'dragonstaff',
  style: 'spell',
  face: 'elder',
  beard: 'sage',
  gear: 'phoenix',
  team: 'robe',
  tall: 2,
  trinkets: ['taiji'],
  colours: { garb: 'jadeDeep', trim: 'gold', hair: 'hairGrey', skin: 'skinTan', light: 'jade' },
});
