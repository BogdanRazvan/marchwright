import { defineCharacter } from '../define';

/** The Moth of Hours at 2 stars (spec 0125): it flies in the hour between day and night. */
export default defineCharacter({
  id: 'dusk_moth',
  name: 'Dusk Moth',
  faction: 'hourglass',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 6,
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
    gild: false,
    color: '#9a8444',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#e6d29a',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.9,
        torso: 1.04,
        arms: 1.06,
        bulk: 0.86,
        hips: 0.94,
        hunch: 0.2,
      },
      head: {
        shape: 'gaunt',
        skin: '#d8c8b0',
        nose: 'none',
        brow: 0.3,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#e6d29a',
        ears: 'big',
        hair: 'mane',
        hairColor: '#6a5a40',
        headwear: 'antenna',
        headwearColor: '#7a6630',
      },
      garb: [
        {
          piece: 'shoulderCape',
          color: '#b49a52',
        },
        {
          piece: 'bracers',
          color: '#7a6630',
        },
        {
          piece: 'belt',
          color: '#8a6a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1800,
    armor: 32,
    magicResist: 26,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 138,
    attackSpeed: 0.88,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'slow_time_dusk_moth',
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
                  value: 160,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'slowed_time',
                durationSec: 3,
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
  upgrade: ['last_moment'],
  stars: 2,
  rarity: 'rare',
});
