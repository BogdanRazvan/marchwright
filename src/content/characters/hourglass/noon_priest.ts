import { defineCharacter } from '../define';

/** The Sundial Keeper at 2 stars (spec 0125): the priest of the hour without shadows. */
export default defineCharacter({
  id: 'noon_priest',
  name: 'Noon Priest',
  faction: 'hourglass',
  class: 'mystic',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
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
    hue: 44,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#9a8444',
    height: 1.02,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#e6d29a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.8,
        torso: 1.1,
        arms: 0.98,
        bulk: 0.96,
        hips: 1.04,
        hunch: 0.12,
      },
      head: {
        shape: 'broad',
        skin: '#bc8860',
        nose: 'hook',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'slits',
        hair: 'bald',
        beard: 'forked',
        headwear: 'turban',
        headwearColor: '#e6d29a',
      },
      garb: [
        {
          piece: 'robe',
          color: '#b49a52',
        },
        {
          piece: 'sash',
          color: '#e0b050',
        },
        {
          piece: 'collar',
          color: '#8a6a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1800,
    armor: 20,
    magicResist: 30,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 130,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'noon_ray_noon_priest',
      name: 'Noon Ray',
      description:
        'A beam hits his target and enemies up to {1.target.beyond} cells behind it for [magic:{0.0}]. Each [burn:burns for {0.1}] a second for [time:{0.1.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 170,
                },
              },
            },
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 25,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'line',
            team: 'enemies',
            beyond: 2,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 170,
                },
              },
            },
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 25,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'high_noon',
      name: 'High Noon',
      role: 'At noon the shadows vanish.',
      description:
        'Every [time:{0.intervalSec}s] the sun strikes the most hurt enemy and others in its row, up to {0.0.target.max} in all, for [magic:{0.0.0}].',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 12,
          steps: [
            {
              target: {
                kind: 'row',
                team: 'enemies',
                max: 6,
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 260,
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
  upgrade: ['high_noon'],
  stars: 2,
  rarity: 'unique',
});
