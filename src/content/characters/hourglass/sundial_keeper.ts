import { defineCharacter } from '../define';

/** The Hourglass Monks' unique caster (spec 0125): he keeps the sundial, and at noon it strikes. */
export default defineCharacter({
  id: 'sundial_keeper',
  name: 'Sundial Keeper',
  faction: 'hourglass',
  class: 'mystic',
  styles: ['dps'],
  pool: 'player',
  cost: 3,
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
    hue: 44,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#9a8444',
    height: 0.98,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#e6d29a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.74,
        torso: 1.06,
        arms: 0.96,
        bulk: 0.92,
        hips: 1.0,
        hunch: 0.16,
      },
      head: {
        shape: 'broad',
        skin: '#c8946a',
        nose: 'broad',
        brow: 0.5,
        jaw: 'none',
        eyes: 'dots',
        hair: 'topknot',
        hairColor: '#2e2418',
        headwear: 'widebrim',
        headwearColor: '#d8c08a',
      },
      garb: [
        {
          piece: 'robe',
          color: '#b49a52',
        },
        {
          piece: 'apron',
          color: '#8a6a3a',
        },
        {
          piece: 'vials',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 900,
    armor: 14,
    magicResist: 24,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 64,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'noon_ray',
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
                  value: 150,
                },
              },
            },
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 20,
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
                  value: 150,
                },
              },
            },
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 20,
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
  upgrade: ['noon_priest'],
  stars: 1,
  rarity: 'unique',
});
