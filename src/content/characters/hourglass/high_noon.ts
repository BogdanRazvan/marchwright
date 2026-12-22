import { defineCharacter } from '../define';

/** The Sundial Keeper at 3 stars (spec 0125): the sun at its height, and nowhere to hide from it. */
export default defineCharacter({
  id: 'high_noon',
  name: 'High Noon',
  faction: 'hourglass',
  class: 'mystic',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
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
    gild: true,
    color: '#9a8444',
    height: 1.08,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#e6d29a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 1.86,
        torso: 1.14,
        arms: 1.0,
        bulk: 1.0,
        hips: 1.06,
        hunch: 0.1,
      },
      head: {
        shape: 'square',
        skin: '#b07c54',
        nose: 'long',
        brow: 0.7,
        jaw: 'strong',
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        hair: 'bald',
        beard: 'braided',
        headwear: 'halo',
        headwearColor: '#ffe9a0',
      },
      garb: [
        {
          piece: 'robe',
          color: '#e6d29a',
        },
        {
          piece: 'mantle',
          color: '#e0b050',
        },
        {
          piece: 'sash',
          color: '#b49a52',
        },
        {
          piece: 'collar',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 3600,
    armor: 26,
    magicResist: 38,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 245,
    attackSpeed: 0.78,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'noon_ray_high_noon',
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
                  value: 200,
                },
              },
            },
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 30,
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
                  value: 200,
                },
              },
            },
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 30,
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
                max: 8,
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 320,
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
  rarity: 'unique',
});
