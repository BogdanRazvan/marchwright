import { defineCharacter } from '../define';
import { rage } from '../../traits';

/** The Wolf Rider line at 3 stars (spec 0117): the howl feeds every orc. */
export default defineCharacter({
  id: 'wolf_lord',
  name: 'Wolf Lord',
  faction: 'orcs',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Axe', 'Barbarian_Cape'],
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
    hue: 120,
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
        head: 0.48,
        legs: 2.0,
        torso: 1.25,
        arms: 1.2,
        bulk: 1.2,
        hips: 1.05,
        hunch: 0.2,
      },
      head: {
        shape: 'square',
        skin: '#6a8f45',
        nose: 'snout',
        brow: 0.7,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#f2d060',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#6e6656',
        headwear: 'antlers',
        headwearColor: '#d8d0bc',
      },
      garb: [
        {
          piece: 'loincloth',
          color: '#5e4422',
        },
        {
          piece: 'mantle',
          color: '#6e6656',
        },
        {
          piece: 'collar',
          color: '#d8d0bc',
        },
      ],
    },
  },
  stats: {
    maxHp: 4420,
    armor: 34,
    magicResist: 26,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 290,
    attackSpeed: 1.0,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'run_them_down_wolf_lord',
      name: 'Run Them Down',
      description:
        'Hits each enemy in line for [dmg:{0.0}] and [bleed:{0.1.perSec}] for [time:{0.1.durationSec}s], then leaps to the farthest enemy. Every orc gains [buff:a rage stack].',
      steps: [
        {
          target: {
            kind: 'line',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 130,
                },
              },
            },
            {
              type: 'ailment',
              element: 'bleed',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 15,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'farthest',
            team: 'enemies',
          },
          effects: [
            {
              type: 'leap',
            },
          ],
        },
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
    passive: {
      id: 'pack_hunt',
      name: 'Pack Hunt',
      role: 'His wolf bites whatever the pack bites.',
      description:
        "When an ally's attack hits the enemy he is fighting, his wolf bites it too for [dmg:{0.0.0}], at most once every {0.cooldownSec}s.",
      triggers: [
        {
          trigger: 'onAllyHit',
          onMyTarget: true,
          cooldownSec: 1,
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 45 } },
                  damageType: 'physical',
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
