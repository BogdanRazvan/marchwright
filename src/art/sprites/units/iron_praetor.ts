/** The Iron Praetor (legion): black iron from crown to greave, a crest from ear to ear, the short sword and the great cloak. Twice a human's size. */
import { legionary } from '../kit/legion';

export const ironPraetor = legionary({
  unit: 'iron_praetor',
  star: 1,
  body: 'general',
  weapon: 'spatha',
  style: 'melee',
  face: 'scarred',
  gear: 'bossed',
  crest: 'fan',
  chest: 'muscle',
  scale: 2,
  colours: { armour: 'darkSteel', skin: 'skinTan', hair: 'hairDark', headwear: 'darkSteel' },
});
