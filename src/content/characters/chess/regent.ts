import { defineCharacter } from '../define';

/** The Prince at two stars (spec 0127): he rules until the King comes of age. */
export default defineCharacter({
  id: 'regent',
  name: 'Regent',
  faction: 'chess',
  class: 'vanguard',
  styles: ['support'],
  pool: 'player',
  cost: 8,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Staff', 'Badge_Shield', 'Knight_Cape'],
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
    height: 0.98,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.86,
        torso: 1.1,
        arms: 1,
        bulk: 1,
        hips: 1.02,
        hunch: 0,
      },
      head: {
        shape: 'square',
        skin: '#e6caa8',
        nose: 'long',
        brow: 0.4,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#8a6a3a',
        beard: 'goatee',
        headwear: 'crown',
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
        {
          piece: 'mantle',
          color: '#26211c',
        },
      ],
    },
  },
  stats: {
    maxHp: 3100,
    armor: 48,
    magicResist: 44,
    moveSpeed: 1.5,
    turnSpeed: 480,
    attackDamage: 90,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 90,
    startingMana: 45,
  },
  abilities: {
    cast: {
      id: 'royal_decree_regent',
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
                  value: 11,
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
                    attackSpeed: 18,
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
          manaRegen: 9,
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
                        attackDamage: 15,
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
  upgrade: ['the_king'],
  stars: 2,
  rarity: 'legendary',
});
