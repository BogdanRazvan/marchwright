import { defineCharacter } from '../define';

/** The Sand Novice at 2 stars (spec 0125): a monk who keeps the hours for everyone. */
export default defineCharacter({
  id: 'time_monk',
  name: 'Time Monk',
  faction: 'hourglass',
  class: 'mystic',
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
    maxHp: 1682,
    armor: 18,
    magicResist: 28,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 105,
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
                flat: 15,
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'borrowed_time',
      name: 'Borrowed Time',
      role: 'Sand runs back into the glass.',
      description:
        'Every [time:{0.intervalSec}s] the most hurt ally (himself included) heals [heal:{0.0.0.amount.pct.value}% of max HP].',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 5,
          steps: [
            {
              target: {
                kind: 'lowest',
                team: 'allies',
                by: 'hpPct',
                includeSelf: true,
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'targetMaxHp',
                      value: 7,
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
  upgrade: ['abbot_of_hours'],
  stars: 2,
  rarity: 'rare',
});
