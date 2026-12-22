import { defineCharacter } from '../define';

/** The top of the Echo line (spec 0123): a copy better than the original. */
export default defineCharacter({
  id: 'perfect_copy',
  name: 'Perfect Copy',
  faction: 'mirror',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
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
    hue: 224,
    accentHue: 40,
    tone: 0.72,
    gild: true,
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
        head: 0.52,
        legs: 2.05,
        torso: 1.26,
        arms: 1.18,
        bulk: 1.0,
        hips: 0.92,
        hunch: 0.06,
      },
      head: {
        shape: 'skull',
        skin: '#e8ecf0',
        nose: 'none',
        brow: 0.6,
        jaw: 'none',
        eyes: 'glow',
        eyeColor: '#cfe4f5',
        hair: 'bald',
        mask: 'iron',
        maskColor: '#e8eef2',
        headwear: 'crown',
        headwearColor: '#cfe4f5',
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
        {
          piece: 'shoulderCape',
          color: '#3a4a58',
        },
      ],
    },
  },
  stats: {
    maxHp: 5000,
    armor: 48,
    magicResist: 36,
    moveSpeed: 2.2,
    turnSpeed: 624,
    attackDamage: 350,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 70,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'reflection_perfect_copy',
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
              durationSec: 6,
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
                  value: 200,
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
                      value: 190,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'unique',
});
