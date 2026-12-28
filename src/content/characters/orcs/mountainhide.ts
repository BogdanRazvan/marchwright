import { defineCharacter } from '../define';
import { rage } from '../../traits';

/** The Pit Brute line at 3 stars (spec 0117): the bellow enrages him. */
export default defineCharacter({
  id: 'mountainhide',
  name: 'Mountainhide',
  faction: 'orcs',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Greataxe', 'Barbarian_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Spin',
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
    hue: 130,
    accentHue: 0,
    tone: 0.7,
    gild: true,
    color: '#5a8a3a',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.4,
      impact: '#c8302a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.43,
        legs: 1.75,
        torso: 1.5,
        arms: 1.35,
        bulk: 1.45,
        hips: 1.4,
        hunch: 0.4,
      },
      head: {
        shape: 'dome',
        skin: '#6f8a52',
        nose: 'snout',
        brow: 1.0,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#e0402a',
        ears: 'big',
        hair: 'mohawk',
        hairColor: '#6e6656',
        headwear: 'horns',
        headwearColor: '#5a5a5a',
      },
      garb: [
        {
          piece: 'apron',
          color: '#5e4422',
        },
        {
          piece: 'spikedPauldrons',
          color: '#5a5a5a',
        },
        {
          piece: 'plating',
          color: '#5a5a5a',
        },
        {
          piece: 'chains',
          color: '#8a8a8a',
        },
      ],
    },
  },
  stats: {
    maxHp: 3930,
    armor: 66,
    magicResist: 36,
    moveSpeed: 1.4,
    turnSpeed: 480,
    attackDamage: 303,
    attackSpeed: 0.62,
    range: 1,
    maxMana: 80,
    startingMana: 40,
  },
  abilities: {
    cast: {
      id: 'bellow_mountainhide',
      name: 'Bellow',
      description:
        'Foes within {0.target.radius} cells [stun:must attack him for {0.0}s] with [weak:{-0.1.buff.stats.pct.moveSpeed}% less move speed, {-0.1.buff.stats.pct.attackDamage}% less attack damage]. Gains [buff:{2.0.buff.stacks} rage] and a [time:{1.0.durationSec}s] [shield:shield of {1.0.amount.pct.value}% max HP per enemy].',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 2,
            team: 'enemies',
          },
          effects: [
            {
              type: 'taunt',
              durationSec: 2,
            },
            {
              type: 'buff',
              buff: {
                id: 'browbeaten',
                durationSec: 2,
                stats: {
                  pct: {
                    moveSpeed: -30,
                    attackDamage: -20,
                  },
                },
                stacking: 'refresh',
              },
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'selfMaxHp',
                  value: 6,
                },
              },
              durationSec: 4,
              perPreviousTarget: true,
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [rage(12, undefined, 2)],
        },
      ],
    },
    passive: {
      id: 'blood_feast',
      name: 'Blood Feast',
      role: 'Every death on the field fills his belly.',
      description:
        'When any other unit dies, friend or foe, he [heal:heals {0.0.0.amount.pct.value}% of his max HP].',
      triggers: [
        {
          trigger: 'onAllyDeath',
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
                      value: 6,
                    },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onEnemyDeath',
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
                      value: 6,
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'unique',
});
