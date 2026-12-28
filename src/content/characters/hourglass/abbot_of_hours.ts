import { defineCharacter } from '../define';

/** The Sand Novice at 3 stars (spec 0125): the abbot who sets the order's clock. */
export default defineCharacter({
  id: 'abbot_of_hours',
  name: 'Abbot of Hours',
  faction: 'hourglass',
  class: 'herald',
  styles: ['support'],
  pool: 'player',
  cost: 16,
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
    gild: true,
    color: '#9a8444',
    height: 1.02,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#e6d29a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.82,
        torso: 1.1,
        arms: 0.96,
        bulk: 0.96,
        hips: 1.06,
        hunch: 0.14,
      },
      head: {
        shape: 'round',
        skin: '#dcb08c',
        nose: 'long',
        brow: 0.6,
        jaw: 'none',
        eyes: 'glow',
        eyeColor: '#f0d890',
        hair: 'tonsure',
        hairColor: '#e8e0cc',
        beard: 'long',
        headwear: 'mitre',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'robe',
          color: '#e6d29a',
        },
        {
          piece: 'mantle',
          color: '#b49a52',
        },
        {
          piece: 'collar',
          color: '#e0b050',
        },
        {
          piece: 'lantern',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 2500,
    armor: 22,
    magicResist: 34,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 155,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 85,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'quicken_abbot_of_hours',
      name: 'Quicken',
      description:
        'Enemies within {1.target.radius} cells lose {1.0.amount} mana. Allies within {0.target.radius} gain {0.1.amount.flat}, [buff:+{0.0.buff.stats.pct.attackSpeed}% attack and +{0.0.buff.stats.pct.moveSpeed}% move speed] for [time:{0.0.buff.durationSec}s]. The most hurt ally regains its health of [time:{2.0.sec}s] ago.',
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
        {
          target: { kind: 'lowest', team: 'allies', by: 'hpPct', includeSelf: true, hurtOnly: true },
          effects: [{ type: 'restore', sec: 2 }],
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
