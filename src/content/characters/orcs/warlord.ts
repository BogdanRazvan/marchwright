import { defineCharacter } from '../define';
import { rage } from '../../traits';

/** The Chieftain, a step up (spec 0117): his leap stuns. */
export default defineCharacter({
  id: 'warlord',
  name: 'Warlord',
  faction: 'orcs',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 8,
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
    tone: 0.65,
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
        legs: 2.0,
        torso: 1.45,
        arms: 1.32,
        bulk: 1.42,
        hips: 1.25,
        hunch: 0.2,
      },
      head: {
        shape: 'broad',
        skin: '#7a9a4e',
        nose: 'broad',
        brow: 1.0,
        jaw: 'heavy',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#2a1a10',
        beard: 'full',
        headwear: 'horns',
        headwearColor: '#d8d0bc',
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
        {
          piece: 'banner',
          color: '#8a2a1a',
        },
      ],
    },
  },
  stats: {
    maxHp: 3380,
    armor: 42,
    magicResist: 34,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 200,
    attackSpeed: 0.88,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'horde_charge_warlord',
      name: 'Horde Charge',
      description:
        'Leaps at the enemy with the most stars for [dmg:{0.1}] and a [stun:{0.2}s stun]. For [time:{1.0.buff.durationSec}s], orcs move [buff:{1.0.buff.stats.pct.moveSpeed}% faster] and their next attack [stun:knocks back {1.0.buff.triggers.0.steps.0.effects.0} cell].',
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
  upgrade: ['bloodking'],
  stars: 2,
  rarity: 'legendary',
});
