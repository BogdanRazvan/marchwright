import { defineCharacter } from '../define';

/** The Sand Novice at 3 stars (spec 0125): the abbot who sets the order's clock. */
export default defineCharacter({
  id: 'abbot_of_hours',
  name: 'Abbot of Hours',
  faction: 'hourglass',
  class: 'mystic',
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
    maxHp: 2242,
    armor: 22,
    magicResist: 34,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 126,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'quicken_abbot_of_hours',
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
                durationSec: 5,
                stacking: 'refresh',
                stats: {
                  pct: {
                    attackSpeed: 30,
                    moveSpeed: 30,
                  },
                },
              },
            },
            {
              type: 'gainMana',
              amount: {
                flat: 20,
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
                      value: 8,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
