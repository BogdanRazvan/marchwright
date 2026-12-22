import { defineCharacter } from '../define';

/** The Long Dark, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'the_long_dark',
  name: 'The Long Dark',
  faction: 'unlit',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  cost: 20,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Sword', 'Spike_Shield', 'Knight_Cape'],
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
    hue: 225,
    accentHue: 48,
    tone: 0.52,
    gild: true,
    color: '#62646e',
    height: 1.25,
    projectile: null,
    feel: {
      weight: 1.55,
      impact: '#a8a090',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.68,
        torso: 1.28,
        arms: 1.21,
        bulk: 1.29,
        hips: 1.25,
        hunch: 0.15,
      },
      parts: {
        torso: 'Knight',
      },
      head: {
        shape: 'long',
        skin: '#f0d6c4',
        nose: 'hook',
        brow: 0.45,
        jaw: 'none',
        eyes: 'slits',
        ears: 'none',
        hair: 'bun',
        hairColor: '#4a3626',
        headwear: 'cowl',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3a3d48',
        },
        {
          piece: 'sash',
          color: '#cdbb88',
        },
        {
          piece: 'beads',
          color: '#cdbb88',
        },
      ],
    },
  },
  stats: {
    maxHp: 4900,
    armor: 56,
    magicResist: 49,
    moveSpeed: 1.5,
    turnSpeed: 360,
    attackDamage: 240,
    attackSpeed: 0.72,
    range: 1,
    maxMana: 90,
    startingMana: 38,
  },
  abilities: {
    cast: {
      id: 'unlit_last_light_3',
      name: 'Last Light',
      headline: 'Shields and silences',
      description:
        'Allies within 2 cells gain a [shield:{0.0}] shield for [time:{0.0.durationSec}s]; enemies there take [magic:{1.0}] and are silenced for [time:{1.1.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 2,
            team: 'allies',
            includeCenter: true,
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'targetMaxHp',
                  value: 19,
                },
              },
              durationSec: 4,
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 2,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 158,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'silence',
              durationSec: 2.2,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'ash_and_embers',
      name: 'Ash and Embers',
      role: 'Every third blow bursts in embers.',
      headline: 'Bursts every third blow',
      description:
        'Every {0.everyN}rd basic attack that hits him bursts: enemies within 1 cell take [magic:{0.0.0}].',
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          everyN: 3,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'enemies',
              },
              effects: [
                {
                  type: 'damage',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 82,
                    },
                  },
                  damageType: 'magic',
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
  rarity: 'legendary',
});
