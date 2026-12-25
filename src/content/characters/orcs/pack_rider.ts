import { defineCharacter } from '../define';

/** The Wolf Rider, a step up (spec 0117): his charge leaves them bleeding. */
export default defineCharacter({
  id: 'pack_rider',
  name: 'Pack Rider',
  faction: 'orcs',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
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
        head: 0.5,
        legs: 1.95,
        torso: 1.2,
        arms: 1.15,
        bulk: 1.1,
        hips: 1.0,
        hunch: 0.2,
      },
      head: {
        shape: 'long',
        skin: '#7a9a4e',
        nose: 'broad',
        brow: 0.6,
        jaw: 'pointed',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'braid',
        hairColor: '#5e3e26',
        beard: 'braided',
      },
      garb: [
        {
          piece: 'loincloth',
          color: '#5e4422',
        },
        {
          piece: 'scarf',
          color: '#8a2a1a',
        },
        {
          piece: 'mantle',
          color: '#6e6656',
        },
      ],
    },
  },
  stats: {
    maxHp: 2180,
    armor: 26,
    magicResist: 20,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 149,
    attackSpeed: 0.95,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'run_them_down_pack_rider',
      name: 'Run Them Down',
      description:
        'Rides through the target, hitting each enemy in line for [dmg:{0.0}] and [bleed:{0.1.perSec}] for [time:{0.1.durationSec}s], then leaps to the farthest enemy.',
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
  upgrade: ['wolf_lord'],
  stars: 2,
  rarity: 'rare',
});
