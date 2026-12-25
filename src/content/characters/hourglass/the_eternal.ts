import { defineCharacter } from '../define';

/** The Child of Yesterday at 3 stars (spec 0125): every age of him at once, and none of them ends. */
export default defineCharacter({
  id: 'the_eternal',
  name: 'The Eternal',
  faction: 'hourglass',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 20,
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
    hue: 44,
    accentHue: 160,
    tone: 0.72,
    gild: true,
    color: '#9a8444',
    height: 1.06,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#e6d29a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.84,
        torso: 1.12,
        arms: 0.98,
        bulk: 0.94,
        hips: 1.02,
        hunch: 0.0,
      },
      head: {
        shape: 'lamp',
        skin: '#f0e0c8',
        nose: 'none',
        brow: 0.2,
        jaw: 'none',
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        hair: 'mane',
        hairColor: '#ffe9a0',
        headwear: 'halo',
        headwearColor: '#ffe9a0',
      },
      garb: [
        {
          piece: 'robe',
          color: '#e6d29a',
        },
        {
          piece: 'shoulderCape',
          color: '#e0b050',
        },
        {
          piece: 'sash',
          color: '#b49a52',
        },
        {
          piece: 'collar',
          color: '#cfe0e8',
        },
      ],
    },
  },
  stats: {
    maxHp: 6780,
    armor: 40,
    magicResist: 48,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 329,
    attackSpeed: 0.78,
    range: 3,
    maxMana: 80,
    startingMana: 40,
  },
  abilities: {
    cast: {
      id: 'yesterday_the_eternal',
      name: 'Yesterday',
      description:
        'Calls {0.0.count} of his past selves to fight beside him, up to {0.0.max} at once. If {0.0.max} already stand, he heals each for [heal:{0.0.full.0.amount.pct.value}% of its max HP] instead.',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'summon',
              unit: 'yesterdays_self',
              count: 2,
              max: 3,
              full: [{ type: 'heal', amount: { pct: { of: 'targetMaxHp', value: 50 } } }],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'older_each_hour',
      name: 'Older Each Hour',
      role: 'Each cast, a year goes by.',
      description:
        'Each cast ages him: [buff:+{0.0.0.buff.stats.pct.attackDamage}% attack damage], [buff:+{0.0.0.buff.stats.pct.maxHp}% max HP], up to {0.0.0.buff.maxStacks} times. New past selves arrive as old as he is; when one falls he heals [heal:{1.0.0.amount.pct.value}% of max HP].',
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'aged',
                    stacking: 'stack',
                    maxStacks: 3,
                    stats: { pct: { attackDamage: 11, maxHp: 9 } },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 5 } } }],
            },
          ],
        },
        {
          trigger: 'onSummoned',
          steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'shareBuff', id: 'aged' }] }],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});
