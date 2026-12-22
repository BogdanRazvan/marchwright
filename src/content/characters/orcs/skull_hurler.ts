import { defineCharacter } from '../define';

/** The Spear Chucker, a step up (spec 0117): the spear bounces. */
export default defineCharacter({
  id: 'skull_hurler',
  name: 'Skull Hurler',
  faction: 'orcs',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 4,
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
    tone: 0.65,
    gild: false,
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
        head: 0.5,
        legs: 1.95,
        torso: 1.2,
        arms: 1.25,
        bulk: 1.05,
        hips: 1.0,
        hunch: 0.2,
      },
      head: {
        shape: 'gaunt',
        skin: '#86a35a',
        nose: 'hook',
        brow: 0.7,
        jaw: 'strong',
        eyes: 'slits',
        ears: 'big',
        hair: 'shaved',
        hairColor: '#1a1410',
        mask: 'bone',
        maskColor: '#d8d0bc',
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
          piece: 'beads',
          color: '#d8d0bc',
        },
      ],
    },
  },
  stats: {
    maxHp: 1360,
    armor: 22,
    magicResist: 16,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 113,
    attackSpeed: 0.82,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'jagged_spear_skull_hurler',
      name: 'Jagged Spear',
      description:
        'Throws a jagged spear at the target for [dmg:{0.0}], plus [dmg:{0.1.dps.pct.value}% a second as bleed] for [time:{0.1.durationSec}s]. It bounces once to the nearest enemy.',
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
                        attackSpeed: 35,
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
  upgrade: ['bonebreaker'],
  stars: 2,
  rarity: 'common',
});
