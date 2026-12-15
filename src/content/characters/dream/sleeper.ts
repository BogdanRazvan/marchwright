import { defineCharacter } from '../define';

/** The Dreamwalkers' common disabler (spec 0126): she sings her target to sleep, into the Dream. */
export default defineCharacter({
  id: 'sleeper',
  name: 'Sleeper',
  faction: 'dream',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 1,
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
    hue: 270,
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
        legs: 1.7,
        torso: 1,
        arms: 0.88,
        bulk: 0.8,
        hips: 1.08,
        hunch: 0,
      },
      head: {
        shape: 'round',
        skin: '#f0d6c4',
        nose: 'small',
        brow: 0.1,
        jaw: 'none',
        eyes: 'slits',
        hair: 'long',
        hairColor: '#2a2446',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3a2f63',
        },
        {
          piece: 'sash',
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
    maxHp: 690,
    armor: 12,
    magicResist: 20,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 58,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'lull',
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
                  value: 130,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'sleep',
              durationSec: 2.5,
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
                        attackSpeed: -6,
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
  upgrade: ['lucid'],
  stars: 1,
  rarity: 'common',
});
