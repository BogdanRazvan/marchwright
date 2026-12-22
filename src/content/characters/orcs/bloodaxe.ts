import { defineCharacter } from '../define';
import { rage } from '../../traits';

/** The Grunt line at 3 stars (spec 0117): kills refill his frenzy. */
export default defineCharacter({
  id: 'bloodaxe',
  name: 'Bloodaxe',
  faction: 'orcs',
  class: 'vanguard',
  styles: ['tank', 'dps'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Axe', '1H_Axe_Offhand', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Dualwield_Melee_Attack_Chop',
      attack2: 'Dualwield_Melee_Attack_Slice',
      attack3: 'Dualwield_Melee_Attack_Stab',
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
    hue: 100,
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
        head: 0.46,
        legs: 1.9,
        torso: 1.4,
        arms: 1.35,
        bulk: 1.42,
        hips: 1.2,
        hunch: 0.3,
      },
      head: {
        shape: 'broad',
        skin: '#4f7536',
        nose: 'snout',
        brow: 1.0,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#e0402a',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#1a1410',
        headwear: 'horns',
        headwearColor: '#d8d0bc',
      },
      garb: [
        {
          piece: 'loincloth',
          color: '#5e4422',
        },
        {
          piece: 'spikedPauldrons',
          color: '#5a5a5a',
        },
        {
          piece: 'chains',
          color: '#8a8a8a',
        },
        {
          piece: 'bracers',
          color: '#3a2c20',
        },
      ],
    },
  },
  stats: {
    maxHp: 3200,
    armor: 56,
    magicResist: 26,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 210,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'cleaving_frenzy_bloodaxe',
      name: 'Cleaving Frenzy',
      description:
        'Spins, hitting every enemy next to him for [dmg:{0.0}], and [heal:heals himself for {1.0.amount.pct.value}%] of the damage dealt. Then he spins again.',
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
                  value: 120,
                },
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
              type: 'heal',
              amount: {
                pct: {
                  of: 'previousStepDamage',
                  value: 40,
                },
              },
            },
          ],
        },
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
                  value: 120,
                },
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
              type: 'heal',
              amount: {
                pct: {
                  of: 'previousStepDamage',
                  value: 40,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'thick_skull',
      name: 'Thick Skull',
      role: 'Pain only makes him angrier.',
      description:
        'The first time he drops below {0.hpThreshold%} health each fight, he gains [buff:{0.0.0.buff.stacks} rage stacks]. Each kill fills [buff:{1.0.0.amount.pct.value}% of his mana].',
      triggers: [
        {
          trigger: 'onLowHealth',
          hpThreshold: 0.5,
          oncePerBattle: true,
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [rage(12, undefined, 2)],
            },
          ],
        },
        {
          trigger: 'onKill',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'gainMana',
                  amount: {
                    pct: {
                      of: 'selfMaxMana',
                      value: 50,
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
  rarity: 'common',
});
