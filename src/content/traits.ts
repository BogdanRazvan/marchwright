import type { TraitDef, TraitThreshold } from '../core/defs';
import type { TriggeredEffect } from '../core/effects/types';

/**
 * The five factions. A unit belongs to exactly one; bonuses count distinct unit IDs on the board.
 * Power per slot is budgeted with `npm run factions` (see .agents/skills/faction-builder).
 */

const repair = (pct: number): TriggeredEffect => ({
  trigger: 'onInterval',
  intervalSec: 1,
  steps: [
    {
      target: { kind: 'self' },
      effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: pct } } }],
    },
  ],
});

const deployTurrets = (count: number): TriggeredEffect => ({
  trigger: 'onBattleStart',
  teamOnce: true,
  steps: [{ target: { kind: 'self' }, effects: [{ type: 'summon', unit: 'sentry_turret', count }] }],
});

const leap: TriggeredEffect = {
  trigger: 'onBattleStart',
  steps: [{ target: { kind: 'farthest', team: 'enemies' }, effects: [{ type: 'dash' }] }],
};

const leapHidden: TriggeredEffect = {
  trigger: 'onBattleStart',
  steps: [
    { target: { kind: 'farthest', team: 'enemies' }, effects: [{ type: 'dash' }] },
    { target: { kind: 'self' }, effects: [{ type: 'stealth', durationSec: 3 }] },
  ],
};

/** Rangers shove back whoever hits them in melee. */
const pushback = (cells: number, rootSec?: number): TriggeredEffect => ({
  trigger: 'onDamaged',
  damageFrom: 'attack',
  steps: [
    {
      target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
      effects: [
        { type: 'knockback', cells },
        ...(rootSec ? [{ type: 'root' as const, durationSec: rootSec }] : []),
      ],
    },
  ],
});

const tier = (t: TraitThreshold): TraitThreshold => t;

export const traits: Record<string, TraitDef> = {
  templars: {
    id: 'templars',
    kind: 'faction',
    name: 'Templars',
    blurb: 'Plate and faith: they hold the line while the crossbows punch through.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'members',
        description: 'Templars gain {stats.flat.armor} armor and {stats.flat.magicResist} magic resist.',
        stats: { flat: { armor: 74, magicResist: 47 } },
      }),
      tier({
        count: 4,
        appliesTo: 'members',
        description: 'Templars gain {stats.flat.armor} armor and {stats.flat.magicResist} magic resist.',
        stats: { flat: { armor: 74, magicResist: 47 } },
      }),
    ],
  },
  mages: {
    id: 'mages',
    kind: 'faction',
    name: 'Mages',
    blurb: 'Where mages gather, the air hums: every spell on the field comes sooner.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description: 'All allies regenerate {stats.flat.manaRegen} mana per second.',
        stats: { flat: { manaRegen: 2.5 } },
      }),
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description: 'All allies regenerate {stats.flat.manaRegen} mana per second.',
        stats: { flat: { manaRegen: 3.5 } },
      }),
      tier({
        count: 6,
        appliesTo: 'allAllies',
        description:
          'All allies regenerate {stats.flat.manaRegen} mana per second and start with {stats.flat.startingMana} extra mana.',
        stats: { flat: { manaRegen: 3.5, startingMana: 5 } },
      }),
    ],
  },
  ninjas: {
    id: 'ninjas',
    kind: 'faction',
    name: 'Ninjas',
    blurb: 'Hard to hit, quick to strike, and never where the front line expects.',
    thresholds: [
      tier({
        count: 3,
        appliesTo: 'members',
        description:
          'Ninjas attack {stats.pct.attackSpeed}% faster and dodge {stats.flat.dodgeChance%} of attacks.',
        stats: { pct: { attackSpeed: 30 }, flat: { dodgeChance: 0.2 } },
      }),
      tier({
        count: 6,
        appliesTo: 'members',
        description:
          'Ninjas attack {stats.pct.attackSpeed}% faster, dodge {stats.flat.dodgeChance%} of attacks, and leap onto the enemy back row when battle starts.',
        stats: { pct: { attackSpeed: 50 }, flat: { dodgeChance: 0.25 } },
        triggers: [leap],
      }),
      tier({
        count: 9,
        appliesTo: 'members',
        description:
          'Ninjas attack {stats.pct.attackSpeed}% faster, dodge {stats.flat.dodgeChance%} of attacks, and leap onto the enemy back row when battle starts, unseen for {0.1.0}s.',
        stats: { pct: { attackSpeed: 150 }, flat: { dodgeChance: 0.5 } },
        triggers: [leapHidden],
      }),
    ],
  },
  robots: {
    id: 'robots',
    kind: 'faction',
    name: 'Robots',
    blurb: 'Each machine does one job perfectly, and the workshop keeps them running.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'members',
        description: 'Robots repair {0.0.0} every second.',
        triggers: [repair(5.4)],
      }),
      tier({
        count: 4,
        appliesTo: 'members',
        description:
          'Robots repair {0.0.0} every second. When battle starts, the team deploys {1.0.0} Sentry Turret that shoots on its own.',
        triggers: [repair(5.4), deployTurrets(1)],
      }),
      tier({
        count: 6,
        appliesTo: 'members',
        description:
          'Robots repair {0.0.0} every second. When battle starts, the team deploys {1.0.0} Sentry Turrets that shoot on their own.',
        triggers: [repair(5.4), deployTurrets(2)],
      }),
    ],
  },
  rangers: {
    id: 'rangers',
    kind: 'faction',
    name: 'Rangers',
    blurb: 'Keep your distance: every cell between bow and target sharpens the shot.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'members',
        description:
          'Rangers deal {stats.flat.damagePerCell}% more attack damage for each cell between them and their target.',
        stats: { flat: { damagePerCell: 15 } },
      }),
      tier({
        count: 4,
        appliesTo: 'members',
        description:
          'Rangers deal {stats.flat.damagePerCell}% more attack damage per cell of distance. When struck by an attack, they push adjacent enemies back {0.0.0} cell.',
        stats: { flat: { damagePerCell: 15 } },
        triggers: [pushback(1)],
      }),
      tier({
        count: 6,
        appliesTo: 'members',
        description:
          'Rangers deal {stats.flat.damagePerCell}% more attack damage per cell of distance. When struck by an attack, they push adjacent enemies back {0.0.0} cells and entangle them for {0.0.1}s.',
        stats: { flat: { damagePerCell: 13 } },
        triggers: [pushback(2, 1)],
      }),
    ],
  },
};
