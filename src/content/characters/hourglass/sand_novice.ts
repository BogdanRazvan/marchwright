import { defineCharacter } from '../define';

/** The Hourglass Monks' rare support (spec 0125): she turns the glass so her brothers act sooner. */
export default defineCharacter({
  id: 'sand_novice',
  name: 'Sand Novice',
  faction: 'hourglass',
  class: 'herald',
  styles: ['support'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff'],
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
    accentHue: 190,
    tone: 0.72,
    gild: false,
    color: '#9a8444',
    height: 0.92,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#e6d29a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.66,
        torso: 1.0,
        arms: 0.9,
        bulk: 0.84,
        hips: 1.0,
        hunch: 0.1,
      },
      head: {
        shape: 'round',
        skin: '#f2d2b4',
        nose: 'small',
        brow: 0.2,
        jaw: 'none',
        eyes: 'dots',
        hair: 'shaved',
        hairColor: '#7a5a3a',
      },
      garb: [
        {
          piece: 'robe',
          color: '#b49a52',
        },
        {
          piece: 'sash',
          color: '#d8c08a',
        },
        {
          piece: 'beads',
          color: '#8a6a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 890,
    armor: 12,
    magicResist: 22,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 50,
    attackSpeed: 0.7,
    range: 3,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'quicken',
      name: 'Quicken',
      description:
        'He and allies within {0.target.radius} cells gain {0.1.amount.flat} mana, [buff:+{0.0.buff.stats.pct.attackSpeed}% attack speed] and [buff:+{0.0.buff.stats.pct.moveSpeed}% move speed] for [time:{0.0.buff.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 2,
            team: 'allies',
            includeCenter: true,
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'quicken',
                durationSec: 4,
                stacking: 'refresh',
                stats: {
                  pct: {
                    attackSpeed: 25,
                    moveSpeed: 20,
                  },
                },
              },
            },
            {
              type: 'gainMana',
              amount: {
                flat: 10,
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'borrowed_time',
      name: 'Borrowed Time',
      role: 'He never spends his own.',
      description:
        'Every [time:{0.intervalSec}s] he takes time from the enemy that hits hardest and lends it to your hardest hitter: for [time:{0.0.0.buff.durationSec}s] one attacks [weak:{-0.0.0.buff.stats.pct.attackSpeed}% slower], the other [buff:{0.1.0.buff.stats.pct.attackSpeed}% faster].',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 5,
          steps: [
            {
              target: { kind: 'strongest' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'time_taken',
                    durationSec: 3,
                    stacking: 'refresh',
                    stats: { pct: { attackSpeed: -15 } },
                  },
                },
              ],
            },
            {
              target: { kind: 'strongestAwake', team: 'allies' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'time_lent',
                    durationSec: 3,
                    stacking: 'refresh',
                    stats: { pct: { attackSpeed: 15 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['time_monk'],
  stars: 1,
  rarity: 'rare',
});
