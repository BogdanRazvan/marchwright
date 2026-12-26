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
    maxHp: 4500,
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
      description:
        'For [time:{0.0.durationSec}s], [buff:steals the lead] of the enemy with most stars in attack damage, attack speed, armor and magic resist. Hits for [dmg:{1.0}].',
      steps: [
        {
          target: { kind: 'mostStars', team: 'enemies' },
          effects: [{ type: 'mimic', durationSec: 5, steals: true }],
        },
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 170 } },
              damageType: 'physical',
            },
          ],
        },
      ],
    },
    passive: {
      id: 'mirror_step',
      name: 'Mirror Step',
      role: 'Steps out of the glass.',
      description:
        'When his mirror sends a skill back, he leaps at the caster for [dmg:{0.0.1}]. Each cast leaves a glass double for [time:{1.0.0.durationSec}s] that taunts foes by it.',
      triggers: [
        {
          trigger: 'onReflect',
          steps: [
            {
              target: { kind: 'eventSource' },
              effects: [
                { type: 'leap' },
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 180 } },
                  damageType: 'physical',
                },
              ],
            },
          ],
        },
        {
          trigger: 'onCast',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'decoy', durationSec: 2.5, hpPct: 12 }] }],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'unique',
});
