import { defineCharacter } from '../define';

/** The Dreamwalkers' rare summoner (spec 0126): a shepherd boy who counts his flock until the enemy nods off. */
export default defineCharacter({
  id: 'counting_sheep',
  name: 'Counting Sheep',
  faction: 'dream',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand'],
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
    accentHue: 330,
    tone: 0.66,
    gild: false,
    color: '#7a6cb0',
    height: 0.9,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.62,
        legs: 1.6,
        torso: 1,
        arms: 0.88,
        bulk: 0.86,
        hips: 1,
        hunch: 0,
      },
      head: {
        shape: 'round',
        skin: '#e8c4a8',
        nose: 'small',
        brow: 0.2,
        jaw: 'none',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#c8a060',
        headwear: 'widebrim',
        headwearColor: '#3a2f63',
      },
      garb: [
        {
          piece: 'scarf',
          color: '#c07a9a',
        },
        {
          piece: 'satchel',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 600,
    armor: 12,
    magicResist: 22,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 36,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'count_sheep',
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
              max: 2,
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
                  durationSec: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['ram_of_dreams'],
  stars: 1,
  rarity: 'rare',
});
