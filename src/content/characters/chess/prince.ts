import { defineCharacter } from '../define';

/** The Chess Court's legendary (spec 0127): he never strikes; the Court fights harder beside him, and must keep him standing. */
export default defineCharacter({
  id: 'prince',
  name: 'Prince',
  faction: 'chess',
  class: 'vanguard',
  styles: ['support'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Staff', 'Badge_Shield'],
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
    hue: 35,
    accentHue: 30,
    tone: 0.7,
    gild: false,
    color: '#4a4038',
    height: 0.95,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.57,
        legs: 1.85,
        torso: 1.06,
        arms: 0.98,
        bulk: 0.92,
        hips: 0.96,
        hunch: 0,
      },
      head: {
        shape: 'round',
        skin: '#f0d6b8',
        nose: 'small',
        brow: 0.2,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#c89a48',
        headwear: 'circlet',
        headwearColor: '#c9a24a',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#26211c',
        },
        {
          piece: 'collar',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1250,
    armor: 36,
    magicResist: 34,
    moveSpeed: 1.5,
    turnSpeed: 480,
    attackDamage: 40,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 90,
    startingMana: 40,
  },
  abilities: {
    cast: {
      id: 'royal_decree',
      name: 'Royal Decree',
      headline: 'Shields the whole court',
      description:
        'Every ally takes a [shield:{0.0} shield] and [buff:+{0.1.buff.stats.pct.attackSpeed}% attack speed] for [time:{0.1.buff.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'all',
            team: 'allies',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'targetMaxHp',
                  value: 10,
                },
              },
              durationSec: 5,
            },
            {
              type: 'buff',
              buff: {
                id: 'decree',
                durationSec: 5,
                stacking: 'refresh',
                stats: {
                  pct: {
                    attackSpeed: 15,
                  },
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'royal_presence',
      name: 'Royal Presence',
      role: 'He never strikes a blow. He never has to.',
      headline: 'Never strikes, inspires',
      description:
        'He never attacks, and gains {stats.flat.manaRegen} mana a second. Allies within {0.0.target.radius} cells of him have [buff:+{0.0.0.buff.stats.pct.attackDamage}% attack damage].',
      piece: {
        kind: 'king',
        noAttack: true,
      },
      stats: {
        flat: {
          manaRegen: 8,
        },
      },
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 1,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 2,
                team: 'allies',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'royal_presence',
                    durationSec: 1.2,
                    stacking: 'refresh',
                    stats: {
                      pct: {
                        attackDamage: 14,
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
  upgrade: ['regent'],
  stars: 1,
  rarity: 'legendary',
});
