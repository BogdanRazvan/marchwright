import { defineCharacter } from '../define';

/** The Living Library's rare summoner (spec 0124): a reader whose paper worms eat what the enemy wears. */
export default defineCharacter({
  id: 'bookworm',
  name: 'Bookworm',
  faction: 'library',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff'],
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
    hue: 170,
    accentHue: 4,
    tone: 0.72,
    gild: false,
    color: '#8a5a3c',
    height: 0.92,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.59,
        legs: 1.64,
        torso: 1.0,
        arms: 0.9,
        bulk: 0.86,
        hips: 0.93,
        hunch: 0.3,
      },
      head: {
        shape: 'round',
        skin: '#f0d0b0',
        nose: 'broad',
        brow: 0.2,
        jaw: 'none',
        eyes: 'dots',
        hair: 'mane',
        hairColor: '#8a5e3c',
      },
      garb: [
        {
          piece: 'robe',
          color: '#ece0c4',
        },
        {
          piece: 'satchel',
          color: '#7a4e30',
        },
        {
          piece: 'scarf',
          color: '#a02a24',
        },
      ],
    },
  },
  stats: {
    maxHp: 760,
    armor: 12,
    magicResist: 22,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 46,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'paper_worm',
      name: 'Paper Worm',
      headline: 'Worms eat buffs',
      description:
        'Folds a paper worm that eats enemy buffs ({0.0.count} a cast), at most {0.0.max} at once; with that many out, each gets a [shield:{0.0.full.0} shield].',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'paper_worm',
              count: 1,
              max: 1,
              full: [
                {
                  type: 'shield',
                  amount: {
                    pct: {
                      of: 'targetMaxHp',
                      value: 20,
                    },
                  },
                  durationSec: 5,
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'bookmark',
      name: 'Bookmark',
      role: 'He never loses his place.',
      headline: 'Mana when worms fall',
      description: 'Each of his worms that falls gives him {0.0.0} mana.',
      triggers: [
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'gainMana',
                  amount: {
                    flat: 25,
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['bookwyrm'],
  stars: 1,
  rarity: 'rare',
});
