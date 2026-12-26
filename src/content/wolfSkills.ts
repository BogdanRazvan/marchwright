import type { AbilityDef } from '../core/defs';
import type { TriggeredEffect } from '../core/effects/types';

/**
 * The Moonbound's wolf skills (spec 0121): once a Moonbound turns, it casts its line's wolf skill instead
 * of its own, on the same mana. One skill per line, shared by its three stars; lists are per star.
 */

/** Cursed Hunter line: vanishes, falls on the weakest enemy and marks it for everyone. */
export const moonstalk: AbilityDef = {
  id: 'moonstalk',
  name: 'Moonstalk',
  description:
    'Vanishes for [time:{0.0.durationSec}s] or until he attacks. He leaps at the enemy with the least health for [dmg:{1.1}]; it takes {1.2.buff.stats.pct.damageTakenMult}% more damage for [time:{1.2.buff.durationSec}s].',
  steps: [
    { target: { kind: 'self' }, effects: [{ type: 'stealth', durationSec: 1.5 }] },
    {
      target: { kind: 'lowest', team: 'enemies', by: 'hp' },
      effects: [
        { type: 'leap' },
        {
          type: 'damage',
          damageType: 'physical',
          amount: { pct: { of: 'selfAttackDamage', value: [170, 185, 210] } },
        },
        {
          type: 'buff',
          buff: {
            id: 'stalked',
            durationSec: [4, 4, 5],
            stacking: 'refresh',
            stats: { pct: { damageTakenMult: 15 } },
          },
        },
      ],
    },
  ],
};

/** The max HP a wolf gains when an enemy dies gorged on: read by Gorge's text and by its growth below. */
const GORGE_HP_PCT = 8;

/** Farmhand line: a huge bite that feeds him; a kill soon after makes him grow (his passive). */
export const gorge: AbilityDef = {
  id: 'gorge',
  name: 'Gorge',
  description: `Bites his target for [dmg:{0.1}] and [heal:heals for {1.0.amount.pct.value}%] of the damage. If it dies within [time:{0.0.buff.durationSec}s], he gains ${GORGE_HP_PCT}% max HP this fight.`,
  steps: [
    {
      target: { kind: 'currentTarget' },
      effects: [
        { type: 'buff', buff: { id: 'gorged', durationSec: 2, stacking: 'refresh' } },
        {
          type: 'damage',
          damageType: 'physical',
          amount: { pct: { of: 'selfAttackDamage', value: [150, 160, 175] } },
        },
      ],
    },
    {
      target: { kind: 'self' },
      effects: [{ type: 'heal', amount: { pct: { of: 'previousStepDamage', value: 100 } } }],
    },
  ],
};

/** Pack Runner line: leaps on the most hurt enemy, pins it, and the pack bites with him. */
export const hamstring: AbilityDef = {
  id: 'hamstring',
  name: 'Hamstring',
  description:
    "Leaps at the most hurt enemy for [dmg:{0.2}], plus [dmg:{1.0}] for each other Moonbound ally next to it. It can't move for [time:{0.1.durationSec}s].",
  steps: [
    {
      target: { kind: 'lowest', team: 'enemies', by: 'hpPct' },
      effects: [
        { type: 'leap' },
        { type: 'root', durationSec: [1.5, 2, 2.5] },
        {
          type: 'damage',
          damageType: 'physical',
          amount: { pct: { of: 'selfAttackDamage', value: [180, 200, 230] } },
        },
      ],
    },
    {
      target: { kind: 'previous' },
      effects: [
        {
          type: 'damage',
          damageType: 'physical',
          amount: { pct: { of: 'selfAttackDamage', value: [100, 110, 130] } },
          perPackmate: true,
        },
      ],
    },
  ],
};

/** Moon Priestess line: a howl that feeds the pack's blood thirst and freezes the enemies near her. */
export const bloodHowl: AbilityDef = {
  id: 'blood_howl',
  name: 'Blood Howl',
  description:
    'Allies within {0.target.radius} cells attack [buff:{0.0.buff.stats.pct.attackSpeed}% faster] and [heal:heal for {0.0.buff.stats.flat.lifeSteal}%] of the damage their attacks deal for [time:{0.0.buff.durationSec}s]. Enemies next to her are [stun:stunned for {1.0.durationSec}s].',
  steps: [
    {
      target: { kind: 'area', center: 'self', radius: 2, team: 'allies', includeCenter: true },
      effects: [
        {
          type: 'buff',
          buff: {
            id: 'blood_howl',
            durationSec: [4, 5, 6],
            stacking: 'refresh',
            stats: { flat: { lifeSteal: 20 }, pct: { attackSpeed: 30 } },
          },
        },
      ],
    },
    {
      target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
      effects: [{ type: 'stun', durationSec: [1, 1.2, 1.5] }],
    },
  ],
};

/** Hulking Brute line: grabs its target and throws it behind him, into his own side. */
export const maul: AbilityDef = {
  id: 'maul',
  name: 'Maul',
  description:
    'Grabs his target and swaps places with it (bosses stay put). It takes [dmg:{0.1}] and is [stun:stunned for {0.2.durationSec}s].',
  steps: [
    {
      target: { kind: 'currentTarget' },
      effects: [
        { type: 'swap', foe: true },
        {
          type: 'damage',
          damageType: 'physical',
          amount: { pct: { of: 'selfAttackDamage', value: [160, 180, 210] } },
        },
        { type: 'stun', durationSec: [1.5, 2, 2.5] },
      ],
    },
  ],
};

/** Alpha line: the roar that sends the pack in: three savage bites each, and the enemies near him cowed. */
export const alphasRoar: AbilityDef = {
  id: 'alphas_roar',
  name: "Alpha's Roar",
  description:
    'For [time:{0.0.buff.durationSec}s], the next {0.0.buff.charges} hits of each Moonbound ally add [dmg:{0.0.buff.triggers.0.steps.0.effects.0}] and [heal:heal it for {0.0.buff.triggers.0.steps.1.effects.0.amount.pct.value}%] of that. Enemies next to him have [weak:{-1.0.buff.stats.pct.armor}% less armor] for [time:{1.0.buff.durationSec}s].',
  steps: [
    {
      target: { kind: 'all', team: 'allies', faction: 'moonbound' },
      effects: [
        {
          type: 'buff',
          buff: {
            id: 'alphas_roar',
            durationSec: 8,
            charges: 3,
            stacking: 'refresh',
            triggers: [
              {
                trigger: 'onAttackHit',
                consumesCharge: true,
                steps: [
                  {
                    target: { kind: 'eventTarget' },
                    effects: [
                      {
                        type: 'damage',
                        damageType: 'physical',
                        amount: { pct: { of: 'selfAttackDamage', value: [50, 55, 65] } },
                      },
                    ],
                  },
                  {
                    target: { kind: 'self' },
                    effects: [{ type: 'heal', amount: { pct: { of: 'previousStepDamage', value: 100 } } }],
                  },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
      effects: [
        {
          type: 'buff',
          buff: { id: 'cowed', durationSec: [4, 5, 6], stacking: 'refresh', stats: { pct: { armor: -30 } } },
        },
      ],
    },
  ],
};

/**
 * Gorge's growth, on the Farmhand line's passive: a wolf who sees an enemy die while gorged on (within the
 * bite's mark) gains max HP for the rest of the fight, stacking, and heals that much.
 */
export const gorgeGrowth: TriggeredEffect = {
  trigger: 'onEnemyDeath',
  targetHas: 'gorged',
  form: 'wolf',
  steps: [
    {
      target: { kind: 'self' },
      effects: [
        {
          type: 'buff',
          buff: { id: 'engorged', stacking: 'stack', stats: { pct: { maxHp: GORGE_HP_PCT } } },
        },
        { type: 'heal', amount: { pct: { of: 'selfMaxHp', value: GORGE_HP_PCT } } },
      ],
    },
  ],
};
