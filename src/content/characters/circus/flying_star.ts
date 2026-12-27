import { defineCharacter } from '../define';

/** The top of the Acrobat line (spec 0119): two more flips, each landing stuns. */
export default defineCharacter({
  id: 'flying_star',
  name: 'Flying Star',
  faction: 'circus',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife', 'Knife_Offhand', 'Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Dualwield_Melee_Attack_Slice',
      attack2: 'Dualwield_Melee_Attack_Stab',
      attack3: '1H_Melee_Attack_Slice_Diagonal',
      cast: 'Dualwield_Melee_Attack_Chop',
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
    hue: 330,
    accentHue: 48,
    tone: 0.7,
    gild: true,
    color: '#e0508a',
    height: 0.95,
    projectile: null,
    feel: {
      weight: 0.7,
      impact: '#ffd27a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.47,
        legs: 2.25,
        torso: 1.1,
        arms: 1.15,
        bulk: 0.82,
        hips: 0.78,
        hunch: 0.0,
      },
      head: {
        shape: 'round',
        skin: '#c89470',
        nose: 'small',
        eyes: 'slits',
        hair: 'long',
        hairColor: '#f4f0e8',
        beard: 'none',
        headwear: 'circlet',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'shoulderCape',
          color: '#e0508a',
        },
        {
          piece: 'sash',
          color: '#e0b050',
        },
        {
          piece: 'bracers',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 3910,
    armor: 34,
    magicResist: 26,
    moveSpeed: 2.4,
    turnSpeed: 768,
    attackDamage: 245,
    attackSpeed: 1.0,
    range: 1,
    maxMana: 60,
    startingMana: 0,
    dodgeChance: 0.15,
  },
  abilities: {
    cast: {
      id: 'somersault_flying_star',
      name: 'Somersault',
      description:
        'Flips to the farthest enemy for [dmg:{0.1}], [shield:safe from harm] for [time:{1.0}s], then to {2.0.count} more for [dmg:{2.0.steps.0.effects.0.amount.pct.value}%]. Those landings give [buff:+{2.0.steps.1.effects.0.buff.stats.flat.dodgeChance%} dodge] for [time:{2.0.steps.1.effects.0.buff.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'farthest',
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
                  value: 150,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'untouchable',
              durationSec: 0.6,
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'chainLeap',
              count: 2,
              everySec: 0.6,
              steps: [
                {
                  target: {
                    kind: 'eventTarget',
                  },
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'physical',
                      amount: {
                        pct: {
                          of: 'selfAttackDamage',
                          value: 120,
                        },
                      },
                    },
                  ],
                },
                {
                  target: { kind: 'self' },
                  effects: [
                    {
                      type: 'buff',
                      buff: {
                        id: 'spotlight',
                        durationSec: 2,
                        stats: { flat: { dodgeChance: 0.5 } },
                        stacking: 'refresh',
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'misdirection',
      name: 'Misdirection',
      role: 'Hard to hit, and the miss hits someone else.',
      description:
        'When she dodges a melee attack, the blow lands on an enemy next to the attacker for [dmg:{0.0.0}], at most once every [time:{0.cooldownSec}s].',
      triggers: [
        {
          trigger: 'onDodge',
          cooldownSec: 0.5,
          fromMelee: true,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'eventSource',
                radius: 1,
                team: 'enemies',
                includeCenter: false,
                max: 1,
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 130 } },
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
