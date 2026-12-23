/** Bearsark (the Frostborn): a brown bear's head for a hood, a red forked beard, bare chested, two hand axes. */
import { frostborn } from '../kit/frostborn';

export const bearsark = frostborn({
  unit: 'bearsark',
  body: 'warrior',
  weapon: 'axe',
  offhand: 'axe',
  style: 'melee',
  face: 'man',
  beard: 'forked',
  gear: 'bearhead',
  chest: 'bare',
  team: 'kilt',
  back: 'cloak',
  bulk: 1,
  colours: {
    fur: 'umber',
    armour: 'leather',
    trim: 'gold',
    hair: 'rust',
  },
});
