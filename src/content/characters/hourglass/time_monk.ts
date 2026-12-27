import { defineCharacter } from '../define';

/** The Sand Novice at 2 stars (spec 0125): a monk who keeps the hours for everyone. */
export default defineCharacter({
  id: 'time_monk',
  name: 'Time Monk',
  faction: 'hourglass',
  class: 'herald',
  styles: ['support'],
  pool: 'player',
  cost: 6,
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
    accentHue: 190,
    tone: 0.72,
    gild: false,
    color: '#9a8444',
    height: 0.98,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#e6d29a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.76,
        torso: 1.04,
        arms: 0.94,
        bulk: 0.88,
        hips: 1.02,
        hunch: 0.08,
      },
      head: {
        shape: 'dome',
        skin: '#e8c4a0',
        nose: 'broad',
        brow: 0.4,
        jaw: 'none',
        eyes: 'slits',
        hair: 'bald',
        beard: 'mustache',
        headwear: 'skullcap',
        headwearColor: '#7a6630',
      },
      garb: [
        {
          piece: 'robe',
          color: '#b49a52',
        },
        {
          piece: 'mantle',
          color: '#d8c08a',
        },
        {
          piece: 'lantern',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 1760,
    armor: 18,
    magicResist: 28,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 110,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'quicken_time_monk',
      name: 'Quicken',
      description:
        'Enemies within {1.target.radius} cells lose {1.0.amount} mana. He and allies within {0.target.radius} cells gain {0.1.amount.flat} mana, [buff:+{0.0.buff.stats.pct.attackSpeed}% attack speed] and [buff:+{0.0.buff.stats.pct.moveSpeed}% move speed] for [time:{0.0.buff.durationSec}s].',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'allies', includeCenter: true },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'quicken',
                durationSec: 4,
                stacking: 'refresh',
                stats: { pct: { attackSpeed: 25, moveSpeed: 20 } },
              },
            },
            { type: 'gainMana', amount: { flat: 12 } },
          ],
        },
        {
          target: { kind: 'area', center: 'self', radius: 3, team: 'enemies' },
          effects: [{ type: 'drainMana', amount: 8 }],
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
                    stats: { pct: { attackSpeed: -20 } },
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
                    stats: { pct: { attackSpeed: 20 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['abbot_of_hours'],
  stars: 2,
  rarity: 'rare',
});
