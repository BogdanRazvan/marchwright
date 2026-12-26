import { defineCharacter } from '../define';

/** The Sleeper at 3 stars (spec 0126): she reads the future in other people's dreams. */
export default defineCharacter({
  id: 'oneiromancer',
  name: 'Oneiromancer',
  faction: 'dream',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 12,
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
    accentHue: 350,
    tone: 0.78,
    gild: true,
    color: '#7a6cb0',
    height: 1,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.82,
        torso: 1.04,
        arms: 0.92,
        bulk: 0.84,
        hips: 1.1,
        hunch: 0,
      },
      head: {
        shape: 'long',
        skin: '#f0d6c4',
        nose: 'small',
        brow: 0.15,
        jaw: 'pointed',
        eyes: 'glow',
        hair: 'bun',
        hairColor: '#d9d6ee',
        headwear: 'halo',
        headwearColor: '#c07a9a',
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
          piece: 'collar',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 2592,
    armor: 24,
    magicResist: 32,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 206,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'lull_oneiromancer',
      name: 'Lull',
      description:
        'Her target takes [magic:{0.0}] and sleeps for [time:{0.1.durationSec}s]. When it wakes or dies, the nearest awake enemy falls asleep for [time:{0.1.wakes.0.effects.0.durationSec}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 170 } }, damageType: 'magic' },
            {
              type: 'sleep',
              durationSec: 3,
              wakes: [
                {
                  target: {
                    kind: 'nearestTo',
                    origin: 'eventTarget',
                    team: 'enemies',
                    count: 1,
                    awake: true,
                  },
                  effects: [{ type: 'sleep', durationSec: 1.5 }],
                },
              ],
            },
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
                    stats: { pct: { attackSpeed: -6 } },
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
