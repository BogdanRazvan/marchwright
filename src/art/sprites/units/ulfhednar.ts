/** Ulfhednar (the Frostborn): a dark wolf's head with burning eyes for a hood, crouched like the beast, throwing axes on his back, a greataxe. */
import { frostborn } from '../kit/frostborn';

export const ulfhednar = frostborn({
  unit: 'ulfhednar',
  body: 'warrior',
  weapon: 'axe2h',
  style: 'melee',
  face: 'man',
  beard: 'forked',
  gear: 'wolfhead',
  chest: 'bare',
  team: 'kilt',
  back: 'cloak',
  bulk: 2,
  stoop: 6,
  paint: 'runes',
  trinkets: ['axes', 'teeth'],
  colours: {
    fur: 'hairDark',
    armour: 'leather',
    trim: 'gold',
    hair: 'hairDark',
    litEyes: true,
  },
});
