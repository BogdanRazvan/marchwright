import { defineCharacter } from '../define';

/** The top of the Kaleidoscope Child line (spec 0123): more glass than child. */
export default defineCharacter({
  id: 'the_shattered_one',
  name: 'The Shattered One',
  faction: 'mirror',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 20,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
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
    hue: 284,
    accentHue: 40,
    tone: 0.72,
    gild: true,
    color: '#7fa3bd',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#e0c8ff',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.65,
        torso: 1.02,
        arms: 0.94,
        bulk: 0.82,
        hips: 0.88,
        hunch: 0.04,
      },
      head: {
        shape: 'skull',
        skin: '#f0ecf8',
        nose: 'none',
        brow: 0.3,
        jaw: 'none',
        eyes: 'glow',
        eyeColor: '#ffffff',
        hair: 'mane',
        hairColor: '#e0c8ff',
        headwear: 'crown',
        headwearColor: '#cfe4f5',
      },
      garb: [
        {
          piece: 'robe',
          color: '#b8a8e0',
        },
        {
          piece: 'scarf',
          color: '#cfe4f5',
        },
        {
          piece: 'collar',
          color: '#e8eef2',
        },
        {
          piece: 'mantle',
          color: '#3a4a58',
        },
      ],
    },
  },
  stats: {
    maxHp: 6000,
    armor: 40,
    magicResist: 48,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 300,
    attackSpeed: 0.8,
    range: 3,
    maxMana: 80,
    startingMana: 40,
  },
  abilities: {
    cast: {
      id: 'kaleidoscope_the_shattered_one',
      name: 'Kaleidoscope',
      description:
        'Splits off {0.0.count} glass shards to fight for him. If he already has {0.0.max}, each gets [buff:{0.0.full.0.charges} mirror] instead, which sends back the next enemy skill to hurt it.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'glass_shard',
              count: 3,
              max: 5,
              full: [
                {
                  type: 'mirror',
                  charges: 1,
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'prism_heart',
      name: 'Prism Heart',
      role: 'Never alone in the glass.',
      description:
        'Starts each fight with {0.0.0.count} glass shards. When one of his shards breaks, he gets [buff:{1.0.0.charges} mirror], which sends back the next enemy skill to hurt him.',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'summon',
                  unit: 'glass_shard',
                  count: 2,
                  max: 2,
                },
              ],
            },
          ],
        },
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'mirror',
                  charges: 1,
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
  rarity: 'legendary',
});
