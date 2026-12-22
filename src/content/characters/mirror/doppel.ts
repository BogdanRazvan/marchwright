import { defineCharacter } from '../define';

/** The Echo evolved (spec 0123): holds the shape longer. */
export default defineCharacter({
  id: 'doppel',
  name: 'Doppel',
  faction: 'mirror',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand', 'Rogue_Cape'],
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
    hue: 222,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#7fa3bd',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#cfe4f5',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 2.02,
        torso: 1.22,
        arms: 1.14,
        bulk: 0.96,
        hips: 0.9,
        hunch: 0.05,
      },
      head: {
        shape: 'skull',
        skin: '#d8dce0',
        nose: 'none',
        brow: 0.4,
        jaw: 'none',
        eyes: 'hollow',
        hair: 'bald',
        mask: 'iron',
        maskColor: '#cfe4f5',
      },
      garb: [
        {
          piece: 'sash',
          color: '#cfe4f5',
        },
        {
          piece: 'bracers',
          color: '#a8b4bc',
        },
        {
          piece: 'chains',
          color: '#e8eef2',
        },
      ],
    },
  },
  stats: {
    maxHp: 2200,
    armor: 38,
    magicResist: 28,
    moveSpeed: 2.2,
    turnSpeed: 624,
    attackDamage: 170,
    attackSpeed: 0.88,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'reflection_doppel',
      name: 'Reflection',
      headline: 'Becomes the strongest',
      description:
        'For [time:{0.0.durationSec}s] he copies the strongest enemy’s higher attack, speed and resists, and its look. Then he strikes his target for [dmg:{1.0}].',
      steps: [
        {
          target: {
            kind: 'mostStars',
            team: 'enemies',
          },
          effects: [
            {
              type: 'mimic',
              durationSec: 5,
            },
          ],
        },
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 170,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'mirror_step',
      name: 'Mirror Step',
      role: 'Steps out of the glass.',
      headline: 'Answers a reflection',
      description:
        'When one of his mirrors sends a skill back, he steps out beside the caster and strikes that caster for [dmg:{0.0.1}].',
      triggers: [
        {
          trigger: 'onReflect',
          steps: [
            {
              target: {
                kind: 'eventSource',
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
          ],
        },
      ],
    },
  },
  upgrade: ['perfect_copy'],
  stars: 2,
  rarity: 'unique',
});
