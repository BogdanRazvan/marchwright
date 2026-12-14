import { defineCharacter } from '../define';

/** The Hourglass Monks' rare blade (spec 0125): a dusk moth whose wings slow time around its prey. */
export default defineCharacter({
  id: 'moth_of_hours',
  name: 'Moth of Hours',
  faction: 'hourglass',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    hue: 44,
    accentHue: 280,
    tone: 0.72,
    gild: false,
    color: '#9a8444',
    height: 0.96,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#e6d29a',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.84,
        torso: 1.0,
        arms: 1.02,
        bulk: 0.82,
        hips: 0.92,
        hunch: 0.18,
      },
      head: {
        shape: 'gaunt',
        skin: '#e4d4c0',
        nose: 'none',
        brow: 0.2,
        jaw: 'pointed',
        eyes: 'hollow',
        ears: 'big',
        hair: 'wild',
        hairColor: '#8a7a5a',
        mask: 'cloth',
        maskColor: '#7a6630',
      },
      garb: [
        {
          piece: 'scarf',
          color: '#b49a52',
        },
        {
          piece: 'bracers',
          color: '#8a6a3a',
        },
        {
          piece: 'sash',
          color: '#7a6630',
        },
      ],
    },
  },
  stats: {
    maxHp: 700,
    armor: 22,
    magicResist: 20,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 52,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'slow_time',
      name: 'Slow Time',
      headline: 'Time slows down',
      description:
        'His target and every enemy next to it take [dmg:{0.0}] and slow down: [buff:{0.1.buff.stats.pct.attackSpeed}% attack and move speed] for [time:{0.1.buff.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
            radius: 1,
            team: 'enemies',
            includeCenter: true,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 140,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'slowed_time',
                durationSec: 2.5,
                stacking: 'refresh',
                stats: {
                  pct: {
                    attackSpeed: -50,
                    moveSpeed: -50,
                  },
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'last_moment',
      name: 'Between Seconds',
      role: 'He lives between two ticks of the clock.',
      headline: 'Strikes again',
      description: 'Every {0.everyN}rd hit, he strikes again at once.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'extraAttack',
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['dusk_moth'],
  stars: 1,
  rarity: 'rare',
});
