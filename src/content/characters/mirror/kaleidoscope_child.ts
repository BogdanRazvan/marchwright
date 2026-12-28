import { defineCharacter } from '../define';

/** The Mirror Order's legendary (spec 0123): a child of broken glass who splits into shards. */
export default defineCharacter({
  id: 'kaleidoscope_child',
  name: 'Kaleidoscope Child',
  faction: 'mirror',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook'],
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
    hue: 280,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#7fa3bd',
    height: 0.85,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#e0c8ff',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.62,
        legs: 1.55,
        torso: 1.0,
        arms: 0.88,
        bulk: 0.75,
        hips: 0.85,
        hunch: 0.02,
      },
      head: {
        shape: 'round',
        skin: '#e8e0f0',
        nose: 'small',
        brow: 0.1,
        jaw: 'none',
        eyes: 'glow',
        eyeColor: '#e0c8ff',
        hair: 'short',
        hairColor: '#c8b8e8',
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
      ],
    },
  },
  stats: {
    maxHp: 961,
    armor: 20,
    magicResist: 30,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 46,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 100,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'kaleidoscope',
      name: 'Kaleidoscope',
      description:
        'Splits off {0.0.count} glass shard to fight (max {0.0.max} summons at once). At the max, each gets [buff:{0.0.full.0.charges} mirror] instead, which sends back the next skill to hurt it.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'glass_shard',
              count: 1,
              max: 3,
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
        'Starts each fight with {0.0.0.count} glass shard. When one of his shards breaks, he gets [buff:{1.0.0.charges} mirror], which sends back the next enemy skill to hurt him.',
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
                  count: 1,
                  max: 1,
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
  upgrade: ['kaleidoscope'],
  stars: 1,
  rarity: 'legendary',
});
