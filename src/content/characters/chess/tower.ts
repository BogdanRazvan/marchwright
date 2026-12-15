import { defineCharacter } from '../define';

/** The Rook at two stars (spec 0127): taller, and harder to move. */
export default defineCharacter({
  id: 'tower',
  name: 'Tower',
  faction: 'chess',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Axe', 'Barbarian_Cape'],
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
    hue: 25,
    accentHue: 30,
    tone: 0.7,
    gild: false,
    color: '#4a4038',
    height: 1.04,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.49,
        legs: 1.62,
        torso: 1.24,
        arms: 1.12,
        bulk: 1.36,
        hips: 1.3,
        hunch: 0.02,
      },
      head: {
        shape: 'broad',
        skin: '#80583e',
        nose: 'broad',
        brow: 0.7,
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'bald',
        beard: 'full',
        hairColor: '#1a1410',
        headwear: 'crest',
        headwearColor: '#26211c',
      },
      garb: [
        {
          piece: 'plating',
          color: '#26211c',
        },
        {
          piece: 'tassets',
          color: '#26211c',
        },
        {
          piece: 'rivets',
          color: '#ece4d0',
        },
      ],
    },
  },
  stats: {
    maxHp: 1700,
    armor: 44,
    magicResist: 36,
    moveSpeed: 1.6,
    turnSpeed: 336,
    attackDamage: 98,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 80,
    startingMana: 25,
  },
  abilities: {
    cast: {
      id: 'castling_tower',
      name: 'Castling',
      headline: 'Trades places, holds',
      description:
        'He trades places with the most hurt ally, takes a [shield:{1.0} shield] for [time:{1.0.durationSec}s] and taunts the enemies beside him for [time:{2.0.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'lowest',
            team: 'allies',
            by: 'hpPct',
            hurtOnly: true,
          },
          effects: [
            {
              type: 'swap',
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
                  value: 17,
                },
              },
              durationSec: 4,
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
              type: 'taunt',
              durationSec: 1.75,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'battering_ram',
      name: 'Battering Ram',
      role: 'A wall that walks, and walls push.',
      headline: 'Pushes them back',
      description: 'Every {0.everyN}rd hit knocks his target back a cell.',
      piece: {
        kind: 'rook',
      },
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
                  type: 'knockback',
                  cells: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['castle'],
  stars: 2,
  rarity: 'common',
});
