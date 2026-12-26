import { defineCharacter } from '../define';

/** The Carnival's tumbler (spec 0119): flips over the front line into the back row. */
export default defineCharacter({
  id: 'acrobat',
  name: 'Acrobat',
  faction: 'circus',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife'],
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
    tone: 0.85,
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
        head: 0.5,
        legs: 2.1,
        torso: 1.05,
        arms: 1.1,
        bulk: 0.78,
        hips: 0.8,
        hunch: 0.0,
      },
      head: {
        shape: 'round',
        skin: '#f4d0b0',
        nose: 'small',
        eyes: 'dots',
        hair: 'bun',
        hairColor: '#d8a040',
        beard: 'none',
      },
      garb: [
        {
          piece: 'sash',
          color: '#e0508a',
        },
        {
          piece: 'bracers',
          color: '#f2e6c8',
        },
      ],
    },
  },
  stats: {
    maxHp: 820,
    armor: 18,
    magicResist: 14,
    moveSpeed: 2.4,
    turnSpeed: 768,
    attackDamage: 56,
    attackSpeed: 0.95,
    range: 1,
    maxMana: 60,
    startingMana: 0,
    dodgeChance: 0.12,
  },
  abilities: {
    cast: {
      id: 'somersault',
      name: 'Somersault',
      description:
        'Flips to the farthest enemy for [dmg:{0.1}] and [shield:cannot be hurt] for [time:{1.0}s].',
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
                  amount: { pct: { of: 'selfAttackDamage', value: 110 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['trapeze_artist'],
  stars: 1,
  rarity: 'rare',
});
