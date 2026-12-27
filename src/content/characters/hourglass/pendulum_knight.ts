import { defineCharacter } from '../define';

/** The Clock Knight at 2 stars (spec 0125): his pendulum swings wider. */
export default defineCharacter({
  id: 'pendulum_knight',
  name: 'Pendulum Knight',
  faction: 'hourglass',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Round_Shield', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    hue: 44,
    accentHue: 30,
    tone: 0.72,
    gild: false,
    color: '#9a8444',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.4,
      impact: '#e6d29a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 1.78,
        torso: 1.3,
        arms: 1.08,
        bulk: 1.2,
        hips: 1.1,
        hunch: 0.06,
      },
      head: {
        shape: 'broad',
        skin: '#e0b48c',
        nose: 'broad',
        brow: 0.7,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'short',
        hairColor: '#3a2c20',
        beard: 'stubble',
        headwear: 'greathelm',
        headwearColor: '#8a6a3a',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#b49a52',
        },
        {
          piece: 'pauldrons',
          color: '#8a6a3a',
        },
        {
          piece: 'greaves',
          color: '#7a6630',
        },
        {
          piece: 'belt',
          color: '#7a6630',
        },
      ],
    },
  },
  stats: {
    maxHp: 1230,
    armor: 40,
    magicResist: 32,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 92,
    attackSpeed: 0.72,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'pendulum_pendulum_knight',
      name: 'Pendulum',
      description:
        'Holds back the damage he takes for [time:{0.0.durationSec}s]; enemies next to him [stun:must attack him]. Then {0.0.selfPct}% lands on him and {0.0.aroundPct}% on [dmg:whoever dealt it], however far.',
      steps: [
        {
          target: { kind: 'self' },
          effects: [{ type: 'hold', durationSec: 2.5, selfPct: 50, aroundPct: 100, toDealers: true }],
        },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [{ type: 'taunt', durationSec: 2.5 }],
        },
      ],
    },
    passive: {
      id: 'twelfth_hour',
      name: 'The Twelfth Hour',
      role: 'Every twelve seconds, the clock strikes.',
      description:
        'Every [time:{0.intervalSec}s] the clock strikes, and he hits his target for [dmg:{0.0.0}].',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 12,
          steps: [
            {
              target: { kind: 'currentTarget' },
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 500 } },
                  damageType: 'physical',
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['second_hand'],
  stars: 2,
  rarity: 'common',
});
