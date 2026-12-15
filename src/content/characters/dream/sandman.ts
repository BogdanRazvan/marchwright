import { defineCharacter } from '../define';

/** The Dreamwalkers' unique disabler (spec 0126): a pinch of his sand, and the whole line nods off. */
export default defineCharacter({
  id: 'sandman',
  name: 'Sandman',
  faction: 'dream',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Spellbook'],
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
    hue: 262,
    accentHue: 330,
    tone: 0.66,
    gild: false,
    color: '#7a6cb0',
    height: 0.95,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 1.64,
        torso: 1.06,
        arms: 0.94,
        bulk: 0.96,
        hips: 1.12,
        hunch: 0.3,
      },
      head: {
        shape: 'dome',
        skin: '#c8a888',
        nose: 'long',
        brow: 0.3,
        jaw: 'none',
        eyes: 'slits',
        hair: 'tonsure',
        hairColor: '#d9d6ee',
        beard: 'long',
        headwear: 'pointed',
        headwearColor: '#3a2f63',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3a2f63',
        },
        {
          piece: 'satchel',
          color: '#c07a9a',
        },
        {
          piece: 'beads',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 1000,
    armor: 16,
    magicResist: 26,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 68,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'sand_cloud',
      name: 'Sand Cloud',
      headline: 'Puts a group asleep',
      description:
        'A cloud of sand on his target and the enemies next to it: [magic:{0.0}], and they fall asleep for [time:{0.1.durationSec}s].',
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
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 140,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'sleep',
              durationSec: 2,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'dreamdust',
      name: 'Dreamdust',
      role: 'Sand in the eyes of the busiest mind.',
      headline: 'Lulls the busiest mind',
      description:
        'Every [time:{0.intervalSec}s] the enemy with the most mana falls asleep for [time:{0.0.0.durationSec}s].',
      dreamer: {
        seesBoth: true,
      },
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 10,
          steps: [
            {
              target: {
                kind: 'mostMana',
                team: 'enemies',
              },
              effects: [
                {
                  type: 'sleep',
                  durationSec: 1.5,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['dustman'],
  stars: 1,
  rarity: 'unique',
});
