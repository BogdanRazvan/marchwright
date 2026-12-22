import { defineCharacter } from '../define';

/** The Clock Knight at 3 stars (spec 0125): the hand that sweeps the dial, and the hour it strikes. */
export default defineCharacter({
  id: 'second_hand',
  name: 'Second Hand',
  faction: 'hourglass',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Sword', 'Knight_Cape'],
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
    gild: true,
    color: '#9a8444',
    height: 1.18,
    projectile: null,
    feel: {
      weight: 1.5,
      impact: '#e6d29a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 1.86,
        torso: 1.36,
        arms: 1.12,
        bulk: 1.28,
        hips: 1.14,
        hunch: 0.04,
      },
      head: {
        shape: 'square',
        skin: '#d8a880',
        nose: 'long',
        brow: 0.8,
        jaw: 'strong',
        eyes: 'glow',
        eyeColor: '#f0d890',
        hair: 'bald',
        beard: 'full',
        headwear: 'crest',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'plating',
          color: '#8a6a3a',
        },
        {
          piece: 'tabard',
          color: '#b49a52',
        },
        {
          piece: 'shoulderCape',
          color: '#e6d29a',
        },
        {
          piece: 'greaves',
          color: '#8a6a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2733,
    armor: 46,
    magicResist: 40,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 180,
    attackSpeed: 0.75,
    range: 1,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'pendulum_second_hand',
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
                  value: 180,
                },
              },
            },
            {
              type: 'taunt',
              durationSec: 3,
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
                  value: 18,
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
                      value: 800,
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
