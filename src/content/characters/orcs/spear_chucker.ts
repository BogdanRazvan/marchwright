import { defineCharacter } from '../define';

/** The Orc Warbands' common thrower (spec 0117): jagged spears that open wounds. */
export default defineCharacter({
  id: 'spear_chucker',
  name: 'Spear Chucker',
  faction: 'orcs',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Spear'],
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
    tone: 0.6,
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
        legs: 1.9,
        torso: 1.15,
        arms: 1.2,
        bulk: 1.0,
        hips: 0.95,
        hunch: 0.15,
      },
      head: {
        shape: 'long',
        skin: '#7a9a4e',
        nose: 'snout',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'dots',
        ears: 'big',
        hair: 'topknot',
        hairColor: '#2a1a10',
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
      ],
    },
  },
  stats: {
    maxHp: 650,
    armor: 14,
    magicResist: 10,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 63,
    attackSpeed: 0.8,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'jagged_spear',
      name: 'Jagged Spear',
      description:
        'Throws a jagged spear at the target for [dmg:{0.0}], plus [dmg:{0.1.dps.pct.value}% a second as bleed] for [time:{0.1.durationSec}s].',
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
                        attackSpeed: 30,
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
  upgrade: ['skull_hurler'],
  stars: 1,
  rarity: 'common',
});
