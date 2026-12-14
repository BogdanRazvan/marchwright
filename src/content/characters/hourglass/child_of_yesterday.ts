import { defineCharacter } from '../define';

/** The Hourglass Monks' legendary (spec 0125): a child who calls the boy he was yesterday to fight. */
export default defineCharacter({
  id: 'child_of_yesterday',
  name: 'Child of Yesterday',
  faction: 'hourglass',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Mage_Cape'],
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
    gild: false,
    color: '#9a8444',
    height: 0.86,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#e6d29a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.62,
        legs: 1.5,
        torso: 1.0,
        arms: 0.88,
        bulk: 0.8,
        hips: 0.9,
        hunch: 0.04,
      },
      head: {
        shape: 'round',
        skin: '#f6dcc0',
        nose: 'small',
        brow: 0.1,
        jaw: 'none',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#c8a060',
        headwear: 'skullcap',
        headwearColor: '#b49a52',
      },
      garb: [
        {
          piece: 'robe',
          color: '#d8c08a',
        },
        {
          piece: 'scarf',
          color: '#b49a52',
        },
      ],
    },
  },
  stats: {
    maxHp: 1000,
    armor: 18,
    magicResist: 30,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 52,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'yesterday',
      name: 'Yesterday',
      headline: 'Calls his past self',
      description:
        'Calls his past self to fight beside him ({0.0.count} a cast), at most {0.0.max} at once; with that many out, each heals [heal:{0.0.full.0}].',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'yesterdays_self',
              count: 1,
              max: 1,
              full: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'targetMaxHp',
                      value: 30,
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'older_each_hour',
      name: 'Older Each Hour',
      role: 'Each cast, a year goes by.',
      headline: 'Grows with each cast',
      description:
        'Each cast ages him: [buff:+{0.0.0.buff.stats.pct.attackDamage}% attack damage] and [buff:+{0.0.0.buff.stats.pct.maxHp}% health] for the fight, up to {0.0.0.buff.maxStacks} times.',
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'aged',
                    stacking: 'stack',
                    maxStacks: 3,
                    stats: {
                      pct: {
                        attackDamage: 8,
                        maxHp: 6,
                      },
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
  upgrade: ['old_man_of_tomorrow'],
  stars: 1,
  rarity: 'legendary',
});
