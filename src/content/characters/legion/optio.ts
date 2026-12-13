import { defineCharacter } from '../define';

/** The Legion's drill sergeant (spec 0116): stabs harder the tighter the line. */
export default defineCharacter({
  id: 'optio',
  name: 'Optio',
  faction: 'legion',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Badge_Shield'],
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
    tone: 0.7,
    gild: false,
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
        head: 0.5,
        legs: 1.95,
        torso: 1.2,
        arms: 1.1,
        bulk: 1.05,
        hips: 1.0,
        hunch: 0.05,
      },
      head: {
        shape: 'square',
        skin: '#f0d0b0',
        nose: 'small',
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#7a4a22',
        headwear: 'coif',
        headwearColor: '#8a8a8a',
      },
      garb: [
        {
          piece: 'tassets',
          color: '#8a6a3a',
        },
        {
          piece: 'sash',
          color: '#a8323a',
        },
      ],
    },
  },
  stats: {
    maxHp: 910,
    armor: 22,
    magicResist: 14,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 67,
    attackSpeed: 0.95,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'gladius_drill',
      name: 'Gladius Drill',
      headline: 'Stab, stab, stab',
      description:
        'Three stabs, [dmg:{0.0}] each, [buff:{0.0.perAdjacentAllyPct}% more] per ally next to him.',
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
      ],
    },
    passive: {
      id: 'close_ranks',
      name: 'Close Ranks',
      role: 'When the man beside him falls, he fights for two.',
      headline: 'Fills the gap',
      description:
        'An ally next to him dies: he attacks [buff:{0.0.0.buff.stats.pct.attackSpeed}% faster] for [time:{0.0.0.buff.durationSec}s].',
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
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['tesserarius'],
  stars: 1,
  rarity: 'rare',
});
