import { defineCharacter } from '../define';
import { rage } from '../../traits';

/** The Chieftain line at 3 stars (spec 0117): he lands like a boulder. */
export default defineCharacter({
  id: 'bloodking',
  name: 'Bloodking',
  faction: 'orcs',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 20,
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
    tone: 0.7,
    gild: true,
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
        head: 0.45,
        legs: 2.05,
        torso: 1.5,
        arms: 1.35,
        bulk: 1.45,
        hips: 1.3,
        hunch: 0.25,
      },
      head: {
        shape: 'dome',
        skin: '#86a35a',
        nose: 'snout',
        brow: 1.0,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#e0402a',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#8a2a1a',
        beard: 'forked',
        headwear: 'crown',
        headwearColor: '#8a8a8a',
      },
      garb: [
        {
          piece: 'spikedPauldrons',
          color: '#5a5a5a',
        },
        {
          piece: 'mantle',
          color: '#8a2a1a',
        },
        {
          piece: 'collar',
          color: '#d8d0bc',
        },
        {
          piece: 'banner',
          color: '#8a2a1a',
        },
        {
          piece: 'chains',
          color: '#8a8a8a',
        },
      ],
    },
  },
  stats: {
    maxHp: 7188,
    armor: 54,
    magicResist: 44,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 401,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'horde_charge_bloodking',
      name: 'Horde Charge',
      description:
        'Leaps at the enemy with most stars for [dmg:{0.1.amount.pct.value}% attack damage] and a [stun:{0.2}s stun]. [stun:Pushes] enemies by him. For [time:{1.0.buff.durationSec}s], orcs run [buff:{1.0.buff.stats.pct.moveSpeed}% faster] and their next hit [stun:pushes].',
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
            {
              type: 'stun',
              durationSec: 1,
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
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});
