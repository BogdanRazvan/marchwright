import { defineCharacter } from '../define';
import { rage } from '../../traits';

/** The Orc Warbands' common brawler (spec 0117): spins and feeds on the wounds. */
export default defineCharacter({
  id: 'grunt',
  name: 'Grunt',
  faction: 'orcs',
  class: 'vanguard',
  styles: ['tank', 'dps'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Axe', '1H_Axe_Offhand'],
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
        head: 0.48,
        legs: 1.8,
        torso: 1.3,
        arms: 1.25,
        bulk: 1.3,
        hips: 1.1,
        hunch: 0.2,
      },
      head: {
        shape: 'broad',
        skin: '#6a8f45',
        nose: 'snout',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'dots',
        ears: 'pointed',
        hair: 'mohawk',
        hairColor: '#1a1410',
      },
      garb: [
        {
          piece: 'loincloth',
          color: '#5e4422',
        },
        {
          piece: 'belt',
          color: '#3a2c20',
        },
      ],
    },
  },
  stats: {
    maxHp: 757,
    armor: 28,
    magicResist: 12,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 52,
    attackSpeed: 0.8,
    range: 1,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'cleaving_frenzy',
      name: 'Cleaving Frenzy',
      description:
        'Spins, hitting every enemy next to him for [dmg:{0.0}], and [heal:heals himself for {1.0.amount.pct.value}%] of the damage dealt.',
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
      ],
    },
    passive: {
      id: 'thick_skull',
      name: 'Thick Skull',
      role: 'Pain only makes him angrier.',
      description:
        'The first time he drops below {0.hpThreshold%} health each fight, he gains [buff:{0.0.0.buff.stacks} rage stacks] ({0.0.0.buff.stats.pct.attackDamage}% attack damage, {0.0.0.buff.stats.pct.attackSpeed}% attack speed each).',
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
      ],
    },
  },
  upgrade: ['ravager'],
  stars: 1,
  rarity: 'common',
});
