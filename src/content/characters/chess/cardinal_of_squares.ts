import { defineCharacter } from '../define';

/** The Bishop at three stars (spec 0127): every square he has blessed still glows. */
export default defineCharacter({
  id: 'cardinal_of_squares',
  name: 'Cardinal of Squares',
  faction: 'chess',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 16,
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
    gild: true,
    color: '#ece4d0',
    height: 1.01,
    projectile: 'orb',
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.76,
        torso: 1.16,
        arms: 0.98,
        bulk: 0.92,
        hips: 1.1,
        hunch: 0.16,
      },
      head: {
        shape: 'gaunt',
        skin: '#d4b898',
        nose: 'long',
        brow: 0.5,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#f0e6c8',
        hair: 'tonsure',
        hairColor: '#e8e4dc',
        beard: 'forked',
        headwear: 'mitre',
        headwearColor: '#26211c',
      },
      garb: [
        {
          piece: 'robe',
          color: '#26211c',
        },
        {
          piece: 'sash',
          color: '#ece4d0',
        },
        {
          piece: 'mantle',
          color: '#ece4d0',
        },
        {
          piece: 'beads',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 3300,
    armor: 24,
    magicResist: 38,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 200,
    attackSpeed: 0.74,
    range: 3,
    maxMana: 80,
    startingMana: 35,
  },
  abilities: {
    cast: {
      id: 'diagonal_cardinal_of_squares',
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
                  value: 190,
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
                  value: 15,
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
                      value: 12,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
