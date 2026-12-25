import { defineCharacter } from '../define';

/** The Sandman at 3 stars (spec 0126): every night of the world is his. */
export default defineCharacter({
  id: 'the_sandman',
  name: 'The Sandman',
  faction: 'dream',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Spellbook', 'Mage_Cape'],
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
    accentHue: 350,
    tone: 0.78,
    gild: true,
    color: '#7a6cb0',
    height: 1.02,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.74,
        torso: 1.12,
        arms: 0.98,
        bulk: 1.02,
        hips: 1.14,
        hunch: 0.25,
      },
      head: {
        shape: 'dome',
        skin: '#c8a888',
        nose: 'long',
        brow: 0.4,
        jaw: 'none',
        eyes: 'glow',
        hair: 'long',
        hairColor: '#d9d6ee',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#d9d6ee',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3a2f63',
        },
        {
          piece: 'mantle',
          color: '#c07a9a',
        },
        {
          piece: 'vials',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 3900,
    armor: 28,
    magicResist: 40,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 265,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'sand_cloud_the_sandman',
      name: 'Sand Cloud',
      description:
        'Sand falls around his target for [time:{0.0.lastsSec}s]. Each enemy it touches takes [magic:{0.0.effects.0}], sleeps [time:{0.0.effects.1.durationSec}s], then misses {0.0.effects.1.wakes.0.effects.0.buff.stats.flat.missChance%} of attacks for [time:{0.0.effects.1.wakes.0.effects.0.buff.durationSec}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'zone',
              radius: 1,
              pulses: 7,
              everySec: 0.5,
              once: true,
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 148 } },
                  damageType: 'magic',
                },
                {
                  type: 'sleep',
                  durationSec: 2.5,
                  wakes: [
                    {
                      target: { kind: 'eventTarget' },
                      effects: [
                        {
                          type: 'buff',
                          buff: {
                            id: 'sand_in_eyes',
                            durationSec: 2.5,
                            stacking: 'refresh',
                            stats: { flat: { missChance: 0.35 } },
                          },
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'dreamdust',
      name: 'Dreamdust',
      role: 'Sand in the eyes of the busiest mind.',
      description:
        'Every [time:{0.intervalSec}s] the enemy with the most mana falls asleep for [time:{0.0.0.durationSec}s].',
      dreamer: { seesBoth: true },
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 8,
          steps: [
            {
              target: { kind: 'mostMana', team: 'enemies' },
              effects: [{ type: 'sleep', durationSec: 2.25 }],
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
