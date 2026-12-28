import type { GodRule, TraitDef } from '../core/defs';

/**
 * The god factions (spec 0173). No line belongs to one: an event marks a 3★ unit with a god, and the unit keeps
 * its faction and class. A god counts chosen units on the board, and bends a rule instead of raising stats.
 */
const god = (
  id: string,
  name: string,
  blurb: string,
  tiers: readonly (readonly [description: string, rule: GodRule])[],
): TraitDef => ({
  id,
  kind: 'god',
  name,
  blurb,
  thresholds: tiers.map(([description, rule], i) => ({
    count: i + 1,
    appliesTo: 'members',
    description,
    god: rule,
  })),
});

const list: readonly TraitDef[] = [
  god('aurex', 'Aurex, the Paid God', 'Pay him and what you carry counts twice.', [
    [
      'Each fight takes {god.gold} gold for each chosen. Paid, the best item each one carries counts twice, stats and effects.',
      { kind: 'paid', gold: 3, items: 1 },
    ],
    [
      'Each fight takes {god.gold} gold for each chosen. Paid, the best {god.items} items each one carries count twice, stats and effects.',
      { kind: 'paid', gold: 3, items: 2 },
    ],
    [
      'Each fight takes {god.gold} gold for each chosen. Paid, all {god.items} items each one carries count twice, stats and effects.',
      { kind: 'paid', gold: 3, items: 3 },
    ],
  ]),
  god(
    'caelis',
    'Caelis, the Choir',
    'One voice starts, and another answers.',
    [40, 55, 70].map((powerPct) => [
      'When a chosen casts, the nearest ally with a skill casts it too, for free, at {god.powerPct}% strength.',
      { kind: 'choir', powerPct },
    ]),
  ),
  god('dorrun', 'Dorrun, the Mountain', 'Push the mountain and you are the one who moves.', [
    ...[2, 4].map(
      (times) =>
        [
          'The first {god.times} stuns, sleeps, roots or pushes aimed at each chosen in a fight land on the enemy who sent them, {god.longer} times as long.',
          { kind: 'mountain', times, longer: 2 },
        ] as const,
    ),
    [
      'Every stun, sleep, root or push aimed at a chosen lands on the enemy who sent it, {god.longer} times as long.',
      { kind: 'mountain', times: 999, longer: 2 },
    ],
  ]),
  god('vessa', 'Vessa, the Heir', 'Nothing the dead carried is wasted.', [
    [
      'When one of the first {god.falls} allies falls, the nearest chosen picks up its best item for the rest of the fight.',
      { kind: 'heir', items: 1, falls: 2 },
    ],
    ...[2, 3].map(
      (items) =>
        [
          'When one of the first {god.falls} allies falls, the nearest chosen picks up its best {god.items} items for the rest of the fight.',
          { kind: 'heir', items, falls: items },
        ] as const,
    ),
  ]),
  god(
    'ulmar',
    'Ulmar, the Thunder Judge',
    'Every spell is a plea, and he has heard enough.',
    [7, 11, 15].map((hpPct) => [
      'While a chosen stands, each enemy that casts is struck by lightning for [magic:{god.hpPct}% of its max health]. Act bosses take a third.',
      { kind: 'judge', hpPct, bossShare: 1 / 3 },
    ]),
  ),
  god('hesh', 'Hesh, the Silence', 'Stand close to him and the words will not come.', [
    ...[50, 75].map(
      (cutPct) =>
        ['Enemies next to a chosen gain {god.cutPct}% less mana.', { kind: 'silence', cutPct }] as const,
    ),
    ['Enemies next to a chosen gain no mana at all.', { kind: 'silence', cutPct: 100 }],
  ]),
  god(
    'sable',
    'Sable, the Debt',
    'Not now. Later, with interest.',
    [8, 10, 12].map((windowSec) => [
      'Damage to a chosen in the first [time:{god.windowSec}s] is only owed. It comes due over the next [time:{god.overSec}s], and each kill wipes {god.wipePct}% of it.',
      { kind: 'debt', windowSec, overSec: 8, wipePct: 40 },
    ]),
  ),
  god(
    'ilven',
    'Ilven, the First Light',
    'Dawn reaches some sooner than others.',
    [2.5, 3, 3.5].map((sec) => [
      'Chosen start the fight [time:{god.sec}s] before everyone else moves.',
      { kind: 'dawn', sec },
    ]),
  ),
  god('tamsin', 'Tamsin, the Thread Cutter', 'She cuts one thread, and never the one you meant.', [
    [
      'Once a fight, the blow that would kill a chosen hits whoever dealt it instead, and nothing can hit the chosen for [time:{god.safeSec}s].',
      { kind: 'thread', times: 1, safeSec: 1.5, bossCapPct: 10 },
    ],
    [
      'Once a fight, the blow that would kill a chosen hits whoever dealt it instead, and nothing can hit the chosen for [time:{god.safeSec}s].',
      { kind: 'thread', times: 1, safeSec: 3, bossCapPct: 10 },
    ],
    [
      'Twice a fight, the blow that would kill a chosen hits whoever dealt it instead, and nothing can hit the chosen for [time:{god.safeSec}s].',
      { kind: 'thread', times: 2, safeSec: 2, bossCapPct: 10 },
    ],
  ]),
  god('pip', 'Pip, the Thirteenth Die', 'He only cheats when it is funny.', [
    [
      'Pip rolls one of six blessings for the chosen each fight. You see it before you place your units.',
      { kind: 'dice', rolls: 1 },
    ],
    [
      'Pip rolls {god.rolls} of six blessings for the chosen each fight, and both count.',
      { kind: 'dice', rolls: 2 },
    ],
    [
      'You choose {god.rolls} of six blessings for the chosen before each fight.',
      { kind: 'dice', rolls: 2, choose: true },
    ],
  ]),
  god(
    'maro',
    'Maro, the Tide',
    'The tide has never asked who stands in it.',
    [5, 4, 3].map((everySec) => [
      'Every [time:{god.everySec}s] the tide drags the enemy’s back row {god.cells} cells toward the nearest chosen and leaves it [stun:stunned] for [time:{god.stunSec}s].',
      { kind: 'tide', everySec, cells: 2, stunSec: 1.75 },
    ]),
  ),
  god(
    'umbriel',
    'Umbriel, the Other Self',
    'You have always been two. He introduces you.',
    [10, 15, 20].map((sharePct) => [
      'A shade of each chosen fights behind the enemy line, over your unit limit, with {god.sharePct}% of its health and attack damage and no items.',
      { kind: 'shade', sharePct },
    ]),
  ),
];

export const gods: Readonly<Record<string, TraitDef>> = Object.fromEntries(list.map((t) => [t.id, t]));
