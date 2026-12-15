import { defineCharacter } from '../define';

/** The Chess Court's common vanguard (spec 0127): a tower on two legs, who castles to the hurt. */
export default defineCharacter({
  id: 'rook',
  name: 'Rook',
  faction: 'chess',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Axe'],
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
    height: 1.01,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 1.6,
        torso: 1.2,
        arms: 1.1,
        bulk: 1.3,
        hips: 1.25,
        hunch: 0.02,
      },
      head: {
        shape: 'square',
        skin: '#8a6248',
        nose: 'broad',
        brow: 0.6,
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'bald',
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
      ],
    },
  },
  stats: {
    maxHp: 760,
    armor: 32,
    magicResist: 26,
    moveSpeed: 1.6,
    turnSpeed: 336,
    attackDamage: 48,
    attackSpeed: 0.68,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'castling',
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
                  value: 14,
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
              durationSec: 1.5,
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
  upgrade: ['tower'],
  stars: 1,
  rarity: 'common',
});
