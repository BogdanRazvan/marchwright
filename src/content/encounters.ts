import type { BandDef } from '../core/defs';

/**
 * Wandering bands met at an encounter (spec 0059 step 3). Members are drawn from `members`, sized by
 * the floor's battle budget; the most valuable is the champion. Four bands can be joined (two of your
 * board in their faction), two trade.
 */
export const bands: Record<string, BandDef> = {
  northmen_raiders: {
    id: 'northmen_raiders',
    name: 'Frostborn raiders',
    text: 'Raiders back from a burned village, loud and laden.',
    faction: 'northmen',
    members: ['raider', 'bearsark', 'harpooner'],
    deal: 'join',
    championItem: true,
  },
  templar_penitents: {
    id: 'templar_penitents',
    name: 'Shield Wall penitents',
    text: 'Penitents walking barefoot to atone. Their knights watch you closely.',
    faction: 'templars',
    members: ['squire', 'foot_archer', 'monk', 'scout'],
    deal: 'join',
  },
  barrow_wanderers: {
    id: 'barrow_wanderers',
    name: 'Barrow wanderers',
    text: 'The dead of an open barrow, walking with nowhere to go.',
    faction: 'barrow',
    members: ['shambler', 'barrow_wight', 'gravedigger', 'bone_archer'],
    deal: 'join',
  },
  dynasty_patrol: {
    id: 'dynasty_patrol',
    name: 'Dynasty patrol',
    text: 'A patrol of the Eastern Dynasty, checking every traveller’s papers.',
    faction: 'empire',
    members: ['genin', 'ashigaru', 'samanera_monk', 'rikishi'],
    deal: 'join',
    championItem: true,
  },
  sellsword_company: {
    id: 'sellsword_company',
    name: 'A sellsword company',
    text: 'Sellswords between contracts. They will trade a blade for a blade.',
    faction: null,
    members: ['raider', 'ashigaru', 'scout', 'fallen_knight'],
    deal: 'trade',
    trades: ['ashigaru', 'scout', 'harpooner', 'fallen_knight', 'rikishi'],
    championItem: true,
  },
  pilgrim_train: {
    id: 'pilgrim_train',
    name: 'A pilgrim train',
    text: 'Pilgrims of many lands, with guards of many lands.',
    faction: null,
    members: ['monk', 'samanera_monk', 'foot_archer', 'gravedigger'],
    deal: 'trade',
    trades: ['monk', 'samanera_monk', 'bone_priest', 'foot_archer', 'genin'],
  },
};
