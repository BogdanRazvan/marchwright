import { defineCharacter } from '../define';

/** Counting Sheep at 2 stars (spec 0126): he rides at the head of the dream flock. */
export default defineCharacter({
  id: 'ram_of_dreams',
  name: 'Ram of Dreams',
  faction: 'dream',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Mage_Cape'],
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
    hue: 300,
    accentHue: 340,
    tone: 0.72,
    gild: false,
    color: '#7a6cb0',
    height: 0.96,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 1.66,
        torso: 1.06,
        arms: 0.92,
        bulk: 0.92,
        hips: 1.02,
        hunch: 0,
      },
      head: {
        shape: 'round',
        skin: '#e8c4a8',
        nose: 'broad',
        brow: 0.3,
        jaw: 'none',
        eyes: 'dots',
        ears: 'big',
        hair: 'wild',
        hairColor: '#f0ece0',
        headwear: 'horns',
        headwearColor: '#d9d6ee',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#f0ece0',
        },
        {
          piece: 'scarf',
          color: '#c07a9a',
        },
        {
          piece: 'belt',
          color: '#3a2f63',
        },
      ],
    },
  },
  stats: {
    maxHp: 1900,
    armor: 18,
    magicResist: 28,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 112,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 25,
  },
  abilities: {
    cast: {
      id: 'count_sheep_ram_of_dreams',
      name: 'Count Sheep',
      headline: 'Calls dream sheep',
      description:
        'Calls {0.0.count} dream sheep, at most {0.0.max} at once. Their fleece makes enemies next to them drowsy.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'dream_sheep',
              count: 1,
              max: 3,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'counted_out',
      name: 'Counted Out',
      role: 'The last sheep jumps the fence.',
      headline: 'Fallen sheep lull foes',
      description:
        'When one of his sheep falls, the enemies next to it fall asleep for [time:{0.0.0.durationSec}s].',
      dreamer: {
        seesBoth: true,
      },
      triggers: [
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: {
                kind: 'area',
                center: 'eventTarget',
                radius: 1,
                team: 'enemies',
              },
              effects: [
                {
                  type: 'sleep',
                  durationSec: 2,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['golden_fleece'],
  stars: 2,
  rarity: 'rare',
});
