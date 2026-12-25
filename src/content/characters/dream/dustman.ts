import { defineCharacter } from '../define';

/** The Sandman at 2 stars (spec 0126): he carries a whole sack of sleep. */
export default defineCharacter({
  id: 'dustman',
  name: 'Dustman',
  faction: 'dream',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 6,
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
    accentHue: 340,
    tone: 0.72,
    gild: false,
    color: '#7a6cb0',
    height: 0.98,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.68,
        torso: 1.1,
        arms: 0.96,
        bulk: 1,
        hips: 1.14,
        hunch: 0.35,
      },
      head: {
        shape: 'dome',
        skin: '#c8a888',
        nose: 'long',
        brow: 0.4,
        jaw: 'none',
        eyes: 'slits',
        hair: 'tonsure',
        hairColor: '#d9d6ee',
        beard: 'forked',
        headwear: 'hood',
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
          piece: 'scarf',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 1950,
    armor: 22,
    magicResist: 32,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 140,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 25,
  },
  abilities: {
    cast: {
      id: 'sand_cloud_dustman',
      name: 'Sand Cloud',
      description:
        'Sand hits his target and enemies next to it for [magic:{0.0}]. They sleep [time:{0.1.durationSec}s], and wake missing {0.1.wakes.0.effects.0.buff.stats.flat.missChance%} of attacks for [time:{0.1.wakes.0.effects.0.buff.durationSec}s].',
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies', includeCenter: true },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 165 } }, damageType: 'magic' },
            {
              type: 'sleep',
              durationSec: 2.25,
              wakes: [
                {
                  target: { kind: 'eventTarget' },
                  effects: [
                    {
                      type: 'buff',
                      buff: {
                        id: 'sand_in_eyes',
                        durationSec: 2,
                        stacking: 'refresh',
                        stats: { flat: { missChance: 0.3 } },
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
          intervalSec: 9,
          steps: [
            { target: { kind: 'mostMana', team: 'enemies' }, effects: [{ type: 'sleep', durationSec: 2 }] },
          ],
        },
      ],
    },
  },
  upgrade: ['the_sandman'],
  stars: 2,
  rarity: 'unique',
});
