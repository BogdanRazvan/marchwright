import { defineCharacter } from '../define';
import { maul } from '../../wolfSkills';

/** The Hulking Brute evolved (spec 0120): his slam stuns. */
export default defineCharacter({
  id: 'ironhide',
  name: 'Ironhide',
  faction: 'moonbound',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Barbarian_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Cheer',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_A',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 212,
    accentHue: 225,
    tone: 0.75,
    gild: false,
    color: '#5c6e9a',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#c8c0b4',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.49,
        legs: 1.6,
        torso: 1.55,
        arms: 1.32,
        bulk: 1.42,
        hips: 1.3,
        hunch: 0.35,
      },
      head: {
        shape: 'broad',
        skin: '#c8a07a',
        nose: 'broad',
        brow: 1.2,
        jaw: 'heavy',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'mohawk',
        hairColor: '#28221e',
        beard: 'full',
        scar: true,
      },
      garb: [
        {
          piece: 'loincloth',
          color: '#4a5476',
        },
        {
          piece: 'chains',
          color: '#6c7684',
        },
        {
          piece: 'collar',
          color: '#6c7684',
        },
      ],
    },
  },
  stats: {
    maxHp: 2160,
    armor: 54,
    magicResist: 28,
    moveSpeed: 1.5,
    turnSpeed: 336,
    attackDamage: 149,
    attackSpeed: 0.6,
    range: 1,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'moon_slam_ironhide',
      name: 'Moon Slam',
      description:
        'Slams enemies next to him for [dmg:{0.0}] and [stun:knocks them back {0.1} cell]. [time:{1.0.delaySec}s] later the ground shakes again: [dmg:{1.0.steps.0.effects.0.amount.pct.value}%] to enemies within {1.0.steps.0.target.radius} cells.',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 130,
                },
              },
            },
            { type: 'knockback', cells: 1 },
          ],
        },
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'later',
              delaySec: 1,
              steps: [
                {
                  target: { kind: 'area', center: 'self', radius: 2, team: 'enemies' },
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'physical',
                      amount: { pct: { of: 'selfAttackDamage', value: 80 } },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    wolf: maul,
    passive: {
      id: 'unnatural_vigor',
      name: 'Unnatural Vigor',
      role: 'Shrugs off blows, not spells.',
      description:
        'Heals [heal:{0.0.0}] a second, except for [time:{1.0.0.buff.durationSec}s] after a skill hurts him. Under {wolf.atPct}% HP he turns wolf, [heal:heals {wolf.healPct}%], hits [buff:{wolf.stats.pct.attackDamage}% harder] and [buff:{wolf.stats.pct.attackSpeed}% faster].',
      wolf: {
        atPct: 50,
        healPct: 15,
        stats: {
          pct: {
            attackDamage: 20,
            attackSpeed: 20,
          },
        },
      },
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 1,
          selfLacks: 'scorched',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 1.5,
                    },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onDamaged',
          damageFrom: 'ability',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'scorched',
                    durationSec: 3,
                    stacking: 'refresh',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['moon_colossus'],
  stars: 2,
  rarity: 'unique',
});
