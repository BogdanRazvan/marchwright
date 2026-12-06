import type { SitesDef } from '../core/defs';

/**
 * Excursions (spec 0071): 1 or 2 dead end gates per act, each opening a small fogged map of 2 to 4
 * depths with a lord at the end. Both acts use this.
 */
export const sites: SitesDef = {
  gates: [1, 2],
  depth: [2, 4],
  width: [1, 3],
  forkChance: 0.4,
  scouts: 2,
  lordTierBonus: 1,
  prizeText: 'Lord fight: an item {tier} tier better',
  themes: [
    {
      id: 'castle',
      name: 'Castle',
      blurb: 'a held keep, its halls full of guards',
      names: ['Ashfall Keep', 'Castle Grimmere', 'The Red Bastion', 'Hollowcrown Hold', 'Thornwall'],
      kinds: { battle: 5, elite: 2, event: 1, treasure: 1 },
    },
    {
      id: 'expedition',
      name: 'Expedition',
      blurb: 'a trek into wild country, with camps on the way',
      names: ['The Salt Trek', 'Ember Gorge', 'The Long Ridge', 'Wolfpine Pass', 'The Drowned Vale'],
      kinds: { battle: 2, event: 4, rest: 2, treasure: 1 },
    },
    {
      id: 'barrow',
      name: 'Barrow',
      blurb: 'a tomb of old kings, rich and well guarded',
      names: ['The Sunken Barrow', 'Kingsgrave', 'The Bone Vault', 'Cairn of Whispers', 'The Hollow Tomb'],
      kinds: { battle: 2, elite: 3, event: 1, treasure: 3 },
    },
  ],
};
