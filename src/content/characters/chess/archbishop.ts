import { defineCharacter } from '../define';

/** The Bishop at two stars (spec 0127): older, and his diagonals longer. */
export default defineCharacter({
  id: 'archbishop',
  name: 'Archbishop',
  faction: 'chess',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Staff', 'Mage_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    hue: 45,
    accentHue: 30,
    tone: 0.7,
    gild: false,
    color: '#ece4d0',
    height: 0.98,
    projectile: 'orb',
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.75,
        torso: 1.14,
        arms: 0.96,
        bulk: 0.88,
        hips: 1.08,
        hunch: 0.12,
      },
      head: {
        shape: 'gaunt',
        skin: '#dcc2a4',
        nose: 'hook',
        brow: 0.4,
        jaw: 'pointed',
        eyes: 'dots',
        hair: 'tonsure',
        hairColor: '#c8c0b0',
        beard: 'long',
        headwear: 'mitre',
        headwearColor: '#ece4d0',
      },
      garb: [
        {
          piece: 'robe',
          color: '#ece4d0',
        },
        {
          piece: 'sash',
          color: '#7b5432',
        },
        {
          piece: 'mantle',
          color: '#ece4d0',
        },
      ],
    },
  },
  stats: {
    maxHp: 1750,
    armor: 18,
    magicResist: 30,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 104,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'diagonal_archbishop',
      name: 'Diagonal',
      headline: 'Burns enemies, mends allies',
      description:
        'A beam along both diagonals through his target: [magic:{0.0}] to each enemy on them, and each ally on them heals [heal:{1.0}].',
      steps: [
        {
          target: {
            kind: 'diagonals',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 150,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'diagonals',
            team: 'allies',
          },
          effects: [
            {
              type: 'heal',
              amount: {
                pct: {
                  of: 'targetMaxHp',
                  value: 12,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'benediction',
      name: 'Benediction',
      role: 'He blesses whoever stands nearest the edge.',
      headline: 'Shields the hurt',
      description:
        'Each time he casts, the most hurt ally takes a [shield:{0.0.0} shield] for [time:{0.0.0.durationSec}s].',
      piece: {
        kind: 'bishop',
      },
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: {
                kind: 'lowest',
                team: 'allies',
                by: 'hpPct',
                includeSelf: true,
              },
              effects: [
                {
                  type: 'shield',
                  amount: {
                    pct: {
                      of: 'targetMaxHp',
                      value: 10,
                    },
                  },
                  durationSec: 4,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['cardinal_of_squares'],
  stars: 2,
  rarity: 'rare',
});
