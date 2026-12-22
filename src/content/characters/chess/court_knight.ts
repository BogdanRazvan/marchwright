import { defineCharacter } from '../define';

/** The Chess Court's rare blade (spec 0127): he leaps in an L, over anyone, to fork the back row. */
export default defineCharacter({
  id: 'court_knight',
  name: 'Court Knight',
  faction: 'chess',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Sword'],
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
    height: 0.95,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.9,
        torso: 1.06,
        arms: 1.02,
        bulk: 1,
        hips: 0.95,
        hunch: 0.12,
      },
      head: {
        shape: 'long',
        skin: '#2e2620',
        nose: 'long',
        brow: 0.5,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#0e0c0a',
        headwear: 'crest',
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
      ],
    },
  },
  stats: {
    maxHp: 820,
    armor: 28,
    magicResist: 22,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 60,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'fork',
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
                  value: 140,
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
                    flat: 35,
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['knight_errant'],
  stars: 1,
  rarity: 'rare',
});
