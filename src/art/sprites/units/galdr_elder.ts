/** Galdr Elder (the Frostborn): a blind seer under a stag's skull, a white beard to his belt, bent on a forked bough, rune stones in the air around him. */
import { frostborn } from '../kit/frostborn';

export const galdrElder = frostborn({
  unit: 'galdr_elder',
  body: 'seer',
  weapon: 'gnarlstaff',
  style: 'spell',
  face: 'blind',
  hair: 'old',
  beard: 'long',
  gear: 'stagskull',
  chest: 'robe',
  team: 'robe',
  back: 'cloak',
  stoop: 5,
  trinkets: ['stones', 'tooled'],
  colours: {
    fur: 'linen',
    armour: 'hairDark',
    trim: 'gold',
    hair: 'hairGrey',
    headwear: 'linen',
    legs: 'stone',
  },
});
