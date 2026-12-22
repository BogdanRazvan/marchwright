import { defineCharacter } from '../define';

/** The Orc Warbands' pit fighter (spec 0117): bellows for the enemy to come to him. */
export default defineCharacter({
  id: 'pit_brute',
  name: 'Pit Brute',
  faction: 'orcs',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Greataxe'],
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
    tone: 0.6,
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
        torso: 1.4,
        arms: 1.3,
        bulk: 1.42,
        hips: 1.35,
        hunch: 0.3,
      },
      head: {
        shape: 'dome',
        skin: '#4f7536',
        nose: 'snout',
        brow: 1.0,
        jaw: 'heavy',
        eyes: 'dots',
        ears: 'big',
        hair: 'bald',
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
      ],
    },
  },
  stats: {
    maxHp: 1000,
    armor: 42,
    magicResist: 20,
    moveSpeed: 1.5,
    turnSpeed: 480,
    attackDamage: 64,
    attackSpeed: 0.6,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'bellow',
      name: 'Bellow',
      description:
        'Enemies within {0.target.radius} cells must [stun:attack him for {0.0}s]. He gains a [shield:shield of {1.0.amount.pct.value}% of his max health] per enemy for [time:{1.0.durationSec}s].',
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
        'When any other unit dies, friend or foe, he [heal:heals {0.0.0.amount.pct.value}% of his max health].',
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
                      value: 4,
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
                      value: 4,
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
  upgrade: ['gorebelly'],
  stars: 1,
  rarity: 'unique',
});
