import { defineCharacter } from '../define';

/** The Pit Brute, a step up (spec 0117): his bellow takes the heart out of their blows. */
export default defineCharacter({
  id: 'gorebelly',
  name: 'Gorebelly',
  faction: 'orcs',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  cost: 6,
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
    tone: 0.65,
    gild: false,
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
        head: 0.44,
        legs: 1.7,
        torso: 1.45,
        arms: 1.32,
        bulk: 1.45,
        hips: 1.4,
        hunch: 0.35,
      },
      head: {
        shape: 'broad',
        skin: '#5a7f3a',
        nose: 'broad',
        brow: 1.0,
        jaw: 'heavy',
        eyes: 'slits',
        ears: 'big',
        hair: 'shaved',
        hairColor: '#1a1410',
        beard: 'stubble',
        scar: true,
      },
      garb: [
        {
          piece: 'apron',
          color: '#5e4422',
        },
        {
          piece: 'chains',
          color: '#8a8a8a',
        },
        {
          piece: 'rivets',
          color: '#5a5a5a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2040,
    armor: 54,
    magicResist: 28,
    moveSpeed: 1.5,
    turnSpeed: 480,
    attackDamage: 141,
    attackSpeed: 0.6,
    range: 1,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'bellow_gorebelly',
      name: 'Bellow',
      description:
        'Foes within {0.target.radius} cells must [stun:attack him for {0.0}s], but [weak:move {-0.1.buff.stats.pct.moveSpeed}% slower with {-0.1.buff.stats.pct.attackDamage}% less attack damage]. He gains a [shield:shield of {1.0.amount.pct.value}% of his max HP] per enemy for [time:{1.0.durationSec}s].',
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
                      value: 5,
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
                      value: 5,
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
  upgrade: ['mountainhide'],
  stars: 2,
  rarity: 'unique',
});
