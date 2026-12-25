import { defineCharacter } from '../define';

/** The Orc Warbands' wolf rider (spec 0117): rides through the line to the back. */
export default defineCharacter({
  id: 'wolf_rider',
  name: 'Wolf Rider',
  faction: 'orcs',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Axe'],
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
        head: 0.5,
        legs: 1.9,
        torso: 1.15,
        arms: 1.1,
        bulk: 1.05,
        hips: 1.0,
        hunch: 0.15,
      },
      head: {
        shape: 'round',
        skin: '#5a7f3a',
        nose: 'snout',
        brow: 0.5,
        jaw: 'pointed',
        eyes: 'dots',
        ears: 'pointed',
        hair: 'long',
        hairColor: '#2a1a10',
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
      ],
    },
  },
  stats: {
    maxHp: 910,
    armor: 18,
    magicResist: 14,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 69,
    attackSpeed: 0.95,
    range: 1,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'run_them_down',
      name: 'Run Them Down',
      description:
        'Rides through the target, hitting each enemy in line for [dmg:{0.0}], then leaps to the farthest enemy.',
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
                  amount: { pct: { of: 'selfAttackDamage', value: 30 } },
                  damageType: 'physical',
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['pack_rider'],
  stars: 1,
  rarity: 'rare',
});
