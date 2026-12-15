import { defineCharacter } from '../define';

/** The Sleeper at 3 stars (spec 0126): she reads the future in other people's dreams. */
export default defineCharacter({
  id: 'oneiromancer',
  name: 'Oneiromancer',
  faction: 'dream',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 12,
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
    hue: 270,
    accentHue: 350,
    tone: 0.78,
    gild: true,
    color: '#7a6cb0',
    height: 1,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.82,
        torso: 1.04,
        arms: 0.92,
        bulk: 0.84,
        hips: 1.1,
        hunch: 0,
      },
      head: {
        shape: 'long',
        skin: '#f0d6c4',
        nose: 'small',
        brow: 0.15,
        jaw: 'pointed',
        eyes: 'glow',
        hair: 'bun',
        hairColor: '#d9d6ee',
        headwear: 'halo',
        headwearColor: '#c07a9a',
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
          piece: 'collar',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 2700,
    armor: 24,
    magicResist: 32,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 215,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'lull_oneiromancer',
      name: 'Lull',
      headline: 'Sings a foe asleep',
      description:
        'Her target takes [magic:{0.0}] and falls asleep for [time:{0.1.durationSec}s]: into the Dream, where only Dreamwalkers and sleepers reach it.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 190,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'sleep',
              durationSec: 3.5,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'heavy_eyes',
      name: 'Heavy Eyes',
      role: 'Her voice makes the eyelids heavy.',
      headline: 'Hits make foes drowsy',
      description:
        'Each hit makes her target drowsy: [buff:{0.0.0.buff.stats.pct.attackSpeed}% attack speed] for [time:{0.0.0.buff.durationSec}s], up to {0.0.0.buff.maxStacks} times.',
      dreamer: {
        seesBoth: true,
      },
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'drowsy',
                    durationSec: 3,
                    stacking: 'stack',
                    maxStacks: 5,
                    stats: {
                      pct: {
                        attackSpeed: -10,
                      },
                    },
                  },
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
  rarity: 'common',
});
