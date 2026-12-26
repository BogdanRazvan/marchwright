import { defineCharacter } from '../define';

/** The Acrobat, a step up (spec 0119): one more flip after landing. */
export default defineCharacter({
  id: 'trapeze_artist',
  name: 'Trapeze Artist',
  faction: 'circus',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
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
    tone: 0.78,
    gild: false,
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
        head: 0.48,
        legs: 2.2,
        torso: 1.05,
        arms: 1.15,
        bulk: 0.8,
        hips: 0.78,
        hunch: 0.0,
      },
      head: {
        shape: 'long',
        skin: '#e8bc98',
        nose: 'small',
        eyes: 'dots',
        hair: 'braid',
        hairColor: '#8a2a1a',
        beard: 'none',
        headwear: 'feather',
        headwearColor: '#e0508a',
      },
      garb: [
        {
          piece: 'sash',
          color: '#e0508a',
        },
        {
          piece: 'scarf',
          color: '#e0b050',
        },
        {
          piece: 'bracers',
          color: '#e0508a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1947,
    armor: 26,
    magicResist: 20,
    moveSpeed: 2.4,
    turnSpeed: 768,
    attackDamage: 138,
    attackSpeed: 0.95,
    range: 1,
    maxMana: 60,
    startingMana: 0,
    dodgeChance: 0.2,
  },
  abilities: {
    cast: {
      id: 'somersault_trapeze_artist',
      name: 'Somersault',
      description:
        'Flips to the farthest enemy for [dmg:{0.1}] and [shield:cannot be hurt] for [time:{1.0}s]. Then flips to the nearest other enemy for [dmg:{2.0.steps.0.effects.0}].',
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
              count: 1,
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
                  amount: { pct: { of: 'selfAttackDamage', value: 120 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['flying_star'],
  stars: 2,
  rarity: 'rare',
});
