import { defineCharacter } from '../define';

/** The Carnival's lion tamer (spec 0119): his lion pounces where he cracks the whip. */
export default defineCharacter({
  id: 'lion_tamer',
  name: 'Lion Tamer',
  faction: 'circus',
  class: 'mystic',
  styles: ['summoner', 'disabler'],
  pool: 'player',
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Wand'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: 'Spellcast_Shoot',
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
    hue: 355,
    accentHue: 40,
    tone: 0.75,
    gild: false,
    color: '#c8302a',
    height: 1.0,
    projectile: 'bolt',
    feel: {
      weight: 1.0,
      impact: '#ffd27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 1.9,
        torso: 1.2,
        arms: 1.15,
        bulk: 1.05,
        hips: 0.95,
        hunch: 0.0,
      },
      head: {
        shape: 'square',
        skin: '#e0b088',
        nose: 'long',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#5e3e26',
        beard: 'mustache',
        headwear: 'widebrim',
        headwearColor: '#c8302a',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#c8302a',
        },
        {
          piece: 'belt',
          color: '#e0b050',
        },
        {
          piece: 'greaves',
          color: '#1e1612',
        },
      ],
    },
  },
  stats: {
    maxHp: 686,
    armor: 14,
    magicResist: 20,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 43,
    attackSpeed: 0.7,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'whip_crack',
      name: 'Whip Crack',
      description:
        'Calls a lion (max {0.0.max} summon at once). The lion leaps at his target for [dmg:{1.0.effects.0.amount.pct.value}% of its attack damage] and [stun:stuns it for {1.0.effects.1}s].',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'circus_lion',
              count: 1,
              max: 1,
              full: [],
            },
          ],
        },
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'pounce',
              unit: 'circus_lion',
              effects: [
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
                {
                  type: 'stun',
                  durationSec: 1,
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'into_the_ring',
      name: 'Into the Ring',
      role: 'Never walks in alone.',
      description: 'Starts every fight with his lion next to him.',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'summon',
                  unit: 'circus_lion',
                  count: 1,
                  max: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['beast_tamer'],
  stars: 1,
  rarity: 'unique',
});
