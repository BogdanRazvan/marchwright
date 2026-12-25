import type { LanesDef } from '../core/defs';

/**
 * The lane map (spec 0060): three lanes, each leaning toward a theme, with 1 or 2 side branches of a
 * flavour that is not the lane's own. Both acts use this.
 */
export const lanes: LanesDef = {
  branches: [1, 2],
  rejoinNeighbour: 0.3,
  branchSplit: 0.35,
  crossings: [2, 3],
  maxGap: 4,
  forkFightBoost: 2,
  themes: [
    {
      id: 'gilded',
      name: 'The Gilded Road',
      blurb: 'fighting pits and smithies line it',
      kinds: ['pit', 'smithy'],
      // Tuned so each theme fills at least 35% of its lane's rolled places (spec 0060 AC-7).
      boost: 12,
    },
    {
      id: 'warpath',
      name: 'The Warpath',
      blurb: 'hard fights and bounties',
      kinds: ['elite', 'bounty', 'siege'],
      // 9 before the smithies of spec 0161 took a share.
      boost: 10,
    },
    {
      id: 'wilds',
      name: 'The Wilds',
      blurb: 'strange sights and games of chance',
      kinds: ['event', 'minigame', 'encounter', 'prisoner'],
      boost: 1.3,
    },
  ],
  flavours: {
    risky: {
      id: 'risky',
      name: 'A risky detour',
      blurb: 'hard fights, then a hidden hoard; lose one and it’s gone',
      signature: ['elite'],
      interior: { elite: 3, bounty: 1, siege: 2, battle: 2 },
      notOn: 'warpath',
      firstFrom: 5,
      firstTo: 14,
    },
    mystery: {
      id: 'mystery',
      name: 'A strange path',
      blurb: 'events, games and secrets',
      signature: ['event'],
      interior: { event: 3, minigame: 3, prisoner: 1 },
      notOn: 'wilds',
      firstFrom: 2,
      firstTo: 14,
    },
    quest: {
      id: 'quest',
      name: 'A quest',
      blurb: 'send a unit on an errand; it meets you at the end',
      signature: ['quest'],
      interior: { event: 2, battle: 2, encounter: 1 },
      last: { battle: 2, event: 2, pit: 1, rest: 1 },
      firstFrom: 3,
      firstTo: 14,
    },
    calm: {
      id: 'calm',
      name: 'A quiet track',
      blurb: 'a breather: a rest and quiet roads',
      signature: ['rest'],
      interior: { event: 2, rest: 1 },
      notOn: 'gilded',
      firstFrom: 2,
      firstTo: 14,
    },
  },
};
