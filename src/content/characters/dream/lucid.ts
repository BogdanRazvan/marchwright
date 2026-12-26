import { defineCharacter } from '../define';

/** The Sleeper at 2 stars (spec 0126): she walks awake through her own dreams. */
export default defineCharacter({
  id: 'lucid',
  name: 'Lucid',
  faction: 'dream',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    hue: 270,
    accentHue: 340,
    tone: 0.72,
    gild: false,
    color: '#7a6cb0',
    height: 0.98,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.76,
        torso: 1.02,
        arms: 0.9,
        bulk: 0.82,
        hips: 1.1,
        hunch: 0,
      },
      head: {
        shape: 'long',
        skin: '#f0d6c4',
        nose: 'small',
        brow: 0.1,
        jaw: 'pointed',
        eyes: 'glow',
        hair: 'long',
        hairColor: '#2a2446',
        headwear: 'circlet',
        headwearColor: '#d9d6ee',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3a2f63',
        },
        {
          piece: 'mantle',
          color: '#c07a9a',
        },
        {
          piece: 'scarf',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 1400,
    armor: 18,
    magicResist: 26,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 120,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'lull_lucid',
      name: 'Lull',
      description:
        "Her target takes [magic:{0.0}] and falls asleep for [time:{0.1.durationSec}s]. It can't act, and only Dreamwalkers and area attacks can hit it.",
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 145 } }, damageType: 'magic' },
            { type: 'sleep', durationSec: 2.75 },
          ],
        },
      ],
    },
    passive: {
      id: 'heavy_eyes',
      name: 'Heavy Eyes',
      role: 'Her voice makes the eyelids heavy.',
      description:
        'Each hit makes her target [weak:{-0.0.0.buff.stats.pct.attackSpeed}% slower to attack] for [time:{0.0.0.buff.durationSec}s]. At {0.0.0.buff.maxStacks} stacks it falls asleep for [time:{1.0.0.durationSec}s] and the stacks are gone.',
      dreamer: { seesBoth: true },
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'drowsy',
                    durationSec: 6,
                    stacking: 'stack',
                    maxStacks: 4,
                    stats: { pct: { attackSpeed: -5 } },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onAttackHit',
          targetHas: 'drowsy',
          targetStacks: 4,
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                { type: 'sleep', durationSec: 1.5 },
                { type: 'endBuff', id: 'drowsy' },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['oneiromancer'],
  stars: 2,
  rarity: 'common',
});
