import { defineCharacter } from '../define';

/** The Hourglass Monks' common tank (spec 0125): a knight wound like a clock, who strikes on the hour. */
export default defineCharacter({
  id: 'clock_knight',
  name: 'Clock Knight',
  faction: 'hourglass',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Round_Shield'],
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
    accentHue: 30,
    tone: 0.72,
    gild: false,
    color: '#9a8444',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#e6d29a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.7,
        torso: 1.22,
        arms: 1.04,
        bulk: 1.12,
        hips: 1.06,
        hunch: 0.05,
      },
      head: {
        shape: 'square',
        skin: '#e8c09a',
        nose: 'small',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#4a3a28',
        headwear: 'coif',
        headwearColor: '#8a6a3a',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#b49a52',
        },
        {
          piece: 'belt',
          color: '#8a6a3a',
        },
        {
          piece: 'pauldrons',
          color: '#7a6630',
        },
      ],
    },
  },
  stats: {
    maxHp: 680,
    armor: 28,
    magicResist: 24,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 52,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'pendulum',
      name: 'Pendulum',
      headline: 'Swings and holds',
      description:
        'Swings for [dmg:{0.0}] at every enemy next to him; they must attack him for [time:{0.1.durationSec}s], and he takes a [shield:{1.0} shield].',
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
                  value: 10,
                },
              },
              durationSec: 4,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'twelfth_hour',
      name: 'The Twelfth Hour',
      role: 'Every twelve seconds, the clock strikes.',
      headline: 'Strikes on the hour',
      description: 'Every [time:{0.intervalSec}s] the clock strikes: a blow on his target for [dmg:{0.0.0}].',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 12,
          steps: [
            {
              target: {
                kind: 'currentTarget',
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 600,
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
  upgrade: ['pendulum_knight'],
  stars: 1,
  rarity: 'common',
});
