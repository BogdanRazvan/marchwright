import { defineCharacter } from '../define';

/** The Optio, a step up (spec 0116): the drill runs through to the man behind. */
export default defineCharacter({
  id: 'tesserarius',
  name: 'Tesserarius',
  faction: 'legion',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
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
    tone: 0.75,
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
        legs: 2.0,
        torso: 1.25,
        arms: 1.15,
        bulk: 1.1,
        hips: 1.0,
        hunch: 0.05,
      },
      head: {
        shape: 'gaunt',
        skin: '#8e5f3e',
        nose: 'hook',
        brow: 0.4,
        eyes: 'slits',
        hair: 'topknot',
        hairColor: '#1a1410',
        beard: 'stubble',
        headwear: 'crest',
        headwearColor: '#f2ead6',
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
        {
          piece: 'bracers',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2320,
    armor: 30,
    magicResist: 20,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 167,
    attackSpeed: 0.95,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'gladius_drill_tesserarius',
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
  upgrade: ['evocatus'],
  stars: 2,
  rarity: 'rare',
});
