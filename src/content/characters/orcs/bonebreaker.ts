import { defineCharacter } from '../define';

/** The Spear Chucker line at 3 stars (spec 0117): the bleed spreads. */
export default defineCharacter({
  id: 'bonebreaker',
  name: 'Bonebreaker',
  faction: 'orcs',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Spear', 'Barbarian_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: '1H_Ranged_Shoot',
      attack3: '2H_Melee_Attack_Stab',
      cast: 'Throw',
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
    hue: 110,
    accentHue: 0,
    tone: 0.7,
    gild: true,
    color: '#5a8a3a',
    height: 1.1,
    projectile: 'harpoon',
    feel: {
      weight: 1.4,
      impact: '#c8302a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.48,
        legs: 2.0,
        torso: 1.25,
        arms: 1.3,
        bulk: 1.15,
        hips: 1.0,
        hunch: 0.2,
      },
      head: {
        shape: 'square',
        skin: '#6f8a52',
        nose: 'snout',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'dots',
        ears: 'big',
        hair: 'mohawk',
        hairColor: '#8a2a1a',
        headwear: 'skullcap',
        headwearColor: '#d8d0bc',
      },
      garb: [
        {
          piece: 'loincloth',
          color: '#5e4422',
        },
        {
          piece: 'quiver',
          color: '#5e4422',
        },
        {
          piece: 'bandolier',
          color: '#3a2c20',
        },
        {
          piece: 'collar',
          color: '#d8d0bc',
        },
      ],
    },
  },
  stats: {
    maxHp: 2780,
    armor: 30,
    magicResist: 22,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 233,
    attackSpeed: 0.85,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'jagged_spear_bonebreaker',
      name: 'Jagged Spear',
      description:
        'Throws a spear for [dmg:{0.0}], plus [dmg:{0.1.dps.pct.value}% a second as bleed] for [time:{0.1.durationSec}s]. It bounces once. A dying enemy passes its bleed to the enemy nearest it.',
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
                  value: 170,
                },
              },
            },
            {
              type: 'ailment',
              element: 'bleed',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 20,
                },
              },
              spreads: true,
            },
          ],
        },
        {
          target: {
            kind: 'nearestTo',
            origin: 'currentTarget',
            team: 'enemies',
            count: 1,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 170,
                },
              },
            },
            {
              type: 'ailment',
              element: 'bleed',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 20,
                },
              },
              spreads: true,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'scent_of_blood',
      name: 'Scent of Blood',
      role: 'Throws faster at anything already bleeding.',
      description:
        'Attacking a bleeding enemy makes all attacks [buff:{0.0.0.buff.stats.pct.attackSpeed}% faster] for [time:{0.0.0.buff.durationSec}s].',
      triggers: [
        {
          trigger: 'onAttack',
          targetHas: 'bleed',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'scent_of_blood',
                    durationSec: 1.5,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
