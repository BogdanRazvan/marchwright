import { defineCharacter } from '../define';

/** The Mirror Order's unique duelist (spec 0123): whoever is strongest, he becomes. */
export default defineCharacter({
  id: 'echo',
  name: 'Echo',
  faction: 'mirror',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand'],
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
    hue: 220,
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
        head: 0.54,
        legs: 2.0,
        torso: 1.18,
        arms: 1.1,
        bulk: 0.92,
        hips: 0.9,
        hunch: 0.04,
      },
      head: {
        shape: 'round',
        skin: '#d8dce0',
        nose: 'none',
        brow: 0.2,
        jaw: 'none',
        eyes: 'hollow',
        hair: 'bald',
        mask: 'veil',
        maskColor: '#e8eef2',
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
      ],
    },
  },
  stats: {
    maxHp: 1120,
    armor: 28,
    magicResist: 22,
    moveSpeed: 2.2,
    turnSpeed: 624,
    attackDamage: 76,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'reflection',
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
              durationSec: 4,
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
                  value: 150,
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
  },
  upgrade: ['doppel'],
  stars: 1,
  rarity: 'unique',
});
