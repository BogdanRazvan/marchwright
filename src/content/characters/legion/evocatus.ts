import { defineCharacter } from '../define';

/** The Optio line at 3 stars (spec 0116): a fallen friend fills his mana. */
export default defineCharacter({
  id: 'evocatus',
  name: 'Evocatus',
  faction: 'legion',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Badge_Shield', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Stab',
      attack2: '1H_Melee_Attack_Chop',
      attack3: '1H_Melee_Attack_Slice_Diagonal',
      cast: '1H_Melee_Attack_Stab',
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
    hue: 345,
    accentHue: 45,
    tone: 0.8,
    gild: true,
    color: '#a8323a',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#f2c27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.48,
        legs: 2.0,
        torso: 1.3,
        arms: 1.2,
        bulk: 1.2,
        hips: 1.05,
        hunch: 0.15,
      },
      head: {
        shape: 'broad',
        skin: '#e8c4a0',
        nose: 'broad',
        brow: 0.7,
        jaw: 'heavy',
        eyes: 'patch',
        hair: 'tonsure',
        hairColor: '#b0b0b0',
        beard: 'long',
        scar: true,
        headwear: 'none',
      },
      garb: [
        {
          piece: 'tassets',
          color: '#8a6a3a',
        },
        {
          piece: 'chains',
          color: '#c9a24a',
        },
        {
          piece: 'pauldrons',
          color: '#8a6a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 5040,
    armor: 38,
    magicResist: 26,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 344,
    attackSpeed: 1.0,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'gladius_drill_evocatus',
      name: 'Gladius Drill',
      headline: 'Stab, stab, stab',
      description:
        'Three stabs, [dmg:{0.0}] each, [buff:{0.0.perAdjacentAllyPct}% more] per ally next to him. The last runs through to the foe behind: [dmg:{1.0}].',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 70,
                },
              },
              perAdjacentAllyPct: 15,
            },
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 70,
                },
              },
              perAdjacentAllyPct: 15,
            },
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 70,
                },
              },
              perAdjacentAllyPct: 15,
            },
          ],
        },
        {
          target: {
            kind: 'line',
            team: 'enemies',
            beyond: 1,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 100,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'close_ranks',
      name: 'Close Ranks',
      role: 'When the man beside him falls, he fights for two.',
      headline: 'Fills the gap',
      description:
        'An ally next to him dies: he attacks [buff:{0.0.0.buff.stats.pct.attackSpeed}% faster] for [time:{0.0.0.buff.durationSec}s], and his mana fills.',
      triggers: [
        {
          trigger: 'onAllyDeath',
          within: 1,
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'close_ranks',
                    durationSec: 4,
                    stats: {
                      pct: {
                        attackSpeed: 40,
                      },
                    },
                    stacking: 'refresh',
                  },
                },
                {
                  type: 'gainMana',
                  amount: {
                    pct: {
                      of: 'selfMaxMana',
                      value: 100,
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
  rarity: 'rare',
});
