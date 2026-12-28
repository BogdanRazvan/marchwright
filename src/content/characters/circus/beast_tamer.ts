import { defineCharacter } from '../define';

/** The Lion Tamer, a step up (spec 0119): a great lion. */
export default defineCharacter({
  id: 'beast_tamer',
  name: 'Beast Tamer',
  faction: 'circus',
  class: 'mystic',
  styles: ['summoner', 'disabler'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Wand', 'Knight_Cape'],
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
    tone: 0.68,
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
        head: 0.5,
        legs: 1.95,
        torso: 1.25,
        arms: 1.2,
        bulk: 1.1,
        hips: 1.0,
        hunch: 0.05,
      },
      head: {
        shape: 'broad',
        skin: '#c89470',
        nose: 'broad',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#3a2618',
        beard: 'full',
        headwear: 'widebrim',
        headwearColor: '#1e1612',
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
          piece: 'pauldrons',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 1420,
    armor: 22,
    magicResist: 26,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 85,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'whip_crack_beast_tamer',
      name: 'Whip Crack',
      description:
        'Calls a great lion (max {0.0.max} summon at once). The lion leaps at his target for [dmg:{1.0.effects.0.amount.pct.value}% of its attack damage] and [stun:stuns it for {1.0.effects.1}s].',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'great_lion',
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
              unit: 'great_lion',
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
      description:
        'Starts every fight with his great lion next to him. The first time it dies, he [buff:calls another] after [time:{1.0.0.delaySec}s].',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            { target: { kind: 'self' }, effects: [{ type: 'summon', unit: 'great_lion', count: 1, max: 1 }] },
          ],
        },
        {
          trigger: 'onSummonDeath',
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'summon', unit: 'great_lion', count: 1, max: 1, delaySec: 3 }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['master_of_beasts'],
  stars: 2,
  rarity: 'unique',
});
