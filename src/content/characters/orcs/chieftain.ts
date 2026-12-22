import { defineCharacter } from '../define';
import { rage } from '../../traits';

/** The Orc Warbands' chieftain (spec 0117): leads the charge at the strongest foe. */
export default defineCharacter({
  id: 'chieftain',
  name: 'Chieftain',
  faction: 'orcs',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Axe', 'Barbarian_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Spin',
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
    hue: 80,
    accentHue: 0,
    tone: 0.6,
    gild: false,
    color: '#5a8a3a',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.4,
      impact: '#c8302a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.46,
        legs: 1.95,
        torso: 1.4,
        arms: 1.3,
        bulk: 1.38,
        hips: 1.2,
        hunch: 0.2,
      },
      head: {
        shape: 'square',
        skin: '#6a8f45',
        nose: 'snout',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'dots',
        ears: 'pointed',
        hair: 'topknot',
        hairColor: '#1a1410',
        beard: 'braided',
        headwear: 'feather',
        headwearColor: '#8a2a1a',
      },
      garb: [
        {
          piece: 'spikedPauldrons',
          color: '#5a5a5a',
        },
        {
          piece: 'loincloth',
          color: '#5e4422',
        },
        {
          piece: 'collar',
          color: '#d8d0bc',
        },
      ],
    },
  },
  stats: {
    maxHp: 1186,
    armor: 30,
    magicResist: 24,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 82,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'horde_charge',
      name: 'Horde Charge',
      description:
        'Leaps at the enemy with the most stars for [dmg:{0.1}]. For [time:{1.0.buff.durationSec}s], orcs move [buff:{1.0.buff.stats.pct.moveSpeed}% faster] and their next attack [stun:knocks back {1.0.buff.triggers.0.steps.0.effects.0} cell].',
      steps: [
        {
          target: {
            kind: 'mostStars',
            team: 'enemies',
          },
          effects: [
            {
              type: 'leap',
            },
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 200,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'all',
            team: 'allies',
            faction: 'orcs',
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'horde_charge',
                durationSec: 3,
                stats: {
                  pct: {
                    moveSpeed: 40,
                  },
                },
                charges: 1,
                triggers: [
                  {
                    trigger: 'onAttackHit',
                    consumesCharge: true,
                    steps: [
                      {
                        target: {
                          kind: 'eventTarget',
                        },
                        effects: [
                          {
                            type: 'knockback',
                            cells: 1,
                          },
                        ],
                      },
                    ],
                  },
                ],
                stacking: 'refresh',
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'trophies',
      name: 'Trophies',
      role: 'Every head he takes drives the horde wilder.',
      description:
        'When he kills an enemy, every orc gains [buff:a rage stack] ({0.0.0.buff.stats.pct.attackDamage}% attack damage, {0.0.0.buff.stats.pct.attackSpeed}% attack speed).',
      triggers: [
        {
          trigger: 'onKill',
          steps: [
            {
              target: {
                kind: 'all',
                team: 'allies',
                faction: 'orcs',
              },
              effects: [rage(12)],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['warlord'],
  stars: 1,
  rarity: 'legendary',
});
