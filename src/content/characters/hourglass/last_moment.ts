import { defineCharacter } from '../define';

/** The Moth of Hours at 3 stars (spec 0125): the moment before the end, stretched out for its prey. */
export default defineCharacter({
  id: 'last_moment',
  name: 'Last Moment',
  faction: 'hourglass',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand', 'Rogue_Cape'],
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
    gild: true,
    color: '#9a8444',
    height: 1.04,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#e6d29a',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 1.96,
        torso: 1.08,
        arms: 1.1,
        bulk: 0.9,
        hips: 0.96,
        hunch: 0.22,
      },
      head: {
        shape: 'skull',
        skin: '#cfc0a8',
        nose: 'none',
        brow: 0.4,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#f0d890',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#e6d29a',
        headwear: 'antenna',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'shoulderCape',
          color: '#e6d29a',
        },
        {
          piece: 'bracers',
          color: '#e0b050',
        },
        {
          piece: 'sash',
          color: '#b49a52',
        },
        {
          piece: 'collar',
          color: '#7a6630',
        },
      ],
    },
  },
  stats: {
    maxHp: 3600,
    armor: 42,
    magicResist: 34,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 265,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 70,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'slow_time_last_moment',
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
                  value: 190,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'slowed_time',
                durationSec: 3.5,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
