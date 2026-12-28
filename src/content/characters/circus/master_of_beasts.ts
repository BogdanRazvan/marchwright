import { defineCharacter } from '../define';

/** The top of the Lion Tamer line (spec 0119): a great lion and a bear. */
export default defineCharacter({
  id: 'master_of_beasts',
  name: 'Master of Beasts',
  faction: 'circus',
  class: 'mystic',
  styles: ['summoner', 'disabler'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Wand', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: 'Spellcast_Shoot',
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
    hue: 355,
    accentHue: 40,
    tone: 0.6,
    gild: true,
    color: '#c8302a',
    height: 1.0,
    projectile: 'bolt',
    feel: {
      weight: 1.0,
      impact: '#ffd27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.49,
        legs: 2.0,
        torso: 1.3,
        arms: 1.2,
        bulk: 1.15,
        hips: 1.05,
        hunch: 0.05,
      },
      head: {
        shape: 'long',
        skin: '#a86a40',
        nose: 'hook',
        brow: 0.4,
        eyes: 'slits',
        hair: 'mane',
        hairColor: '#c8a060',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#c8a060',
        },
        {
          piece: 'tabard',
          color: '#c8302a',
        },
        {
          piece: 'pauldrons',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 3730,
    armor: 28,
    magicResist: 34,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 210,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 70,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'whip_crack_master_of_beasts',
      name: 'Whip Crack',
      description:
        'Calls his great lion and bear (max {0.0.max} of each at once). Each leaps at his target for [dmg:{2.0.effects.0.amount.pct.value}% of its own attack damage] and [stun:stuns it for {2.0.effects.1}s].',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'great_lion',
              count: 1,
              max: 1,
              full: [],
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'circus_bear',
              count: 1,
              max: 1,
              full: [],
            },
          ],
        },
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'pounce',
              unit: 'great_lion',
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 120,
                    },
                  },
                },
                {
                  type: 'stun',
                  durationSec: 1,
                },
              ],
            },
            {
              type: 'pounce',
              unit: 'circus_bear',
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 120,
                    },
                  },
                },
                {
                  type: 'stun',
                  durationSec: 1,
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'into_the_ring',
      name: 'Into the Ring',
      role: 'Never walks in alone.',
      description: 'Starts every fight with his great lion and his bear next to him.',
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
                  unit: 'great_lion',
                  count: 1,
                  max: 1,
                },
                {
                  type: 'summon',
                  unit: 'circus_bear',
                  count: 1,
                  max: 1,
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
  rarity: 'unique',
});
