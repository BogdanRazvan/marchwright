import { defineCharacter } from '../define';

/** The Knight at two stars (spec 0127): he rides off the board's edge and back. */
export default defineCharacter({
  id: 'knight_errant',
  name: 'Knight Errant',
  faction: 'chess',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Sword', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Spin',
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
    hue: 30,
    accentHue: 30,
    tone: 0.7,
    gild: false,
    color: '#4a4038',
    height: 0.98,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.92,
        torso: 1.08,
        arms: 1.04,
        bulk: 1.06,
        hips: 0.98,
        hunch: 0.12,
      },
      head: {
        shape: 'long',
        skin: '#3a3028',
        nose: 'long',
        brow: 0.5,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#0e0c0a',
        headwear: 'feather',
        headwearColor: '#ece4d0',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#26211c',
        },
        {
          piece: 'mantle',
          color: '#26211c',
        },
        {
          piece: 'bracers',
          color: '#ece4d0',
        },
      ],
    },
  },
  stats: {
    maxHp: 2030,
    armor: 38,
    magicResist: 28,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 146,
    attackSpeed: 0.88,
    range: 1,
    maxMana: 70,
    startingMana: 25,
  },
  abilities: {
    cast: {
      id: 'fork_knight_errant',
      name: 'Fork',
      headline: 'Leaps behind the line',
      description: 'He leaps beside the farthest enemy, then strikes every enemy around him for [dmg:{1.0}].',
      steps: [
        {
          target: {
            kind: 'farthest',
            team: 'enemies',
          },
          effects: [
            {
              type: 'leap',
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
                  value: 160,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'capture_and_ride',
      name: 'Capture and Ride',
      role: 'He takes a piece and is already gone.',
      headline: 'Kills refill him',
      description: 'Each kill gives him {0.0.0.amount.flat} mana.',
      piece: {
        kind: 'knight',
      },
      triggers: [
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
                    flat: 40,
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['black_knight'],
  stars: 2,
  rarity: 'rare',
});
