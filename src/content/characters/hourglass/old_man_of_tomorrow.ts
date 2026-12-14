import { defineCharacter } from '../define';

/** The Child of Yesterday at 2 stars (spec 0125): the same soul, grown old in one fight. */
export default defineCharacter({
  id: 'old_man_of_tomorrow',
  name: 'Old Man of Tomorrow',
  faction: 'hourglass',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 8,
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
    gild: false,
    color: '#9a8444',
    height: 0.96,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#e6d29a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.7,
        torso: 1.04,
        arms: 0.9,
        bulk: 0.86,
        hips: 0.96,
        hunch: 0.36,
      },
      head: {
        shape: 'long',
        skin: '#e0c4a8',
        nose: 'long',
        brow: 0.7,
        jaw: 'none',
        eyes: 'slits',
        hair: 'long',
        hairColor: '#f0ead8',
        beard: 'long',
        headwear: 'pointed',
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
          piece: 'beads',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 2900,
    armor: 30,
    magicResist: 40,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 160,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'yesterday_old_man_of_tomorrow',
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
              max: 2,
              full: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'targetMaxHp',
                      value: 40,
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
                        attackDamage: 10,
                        maxHp: 8,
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
  upgrade: ['the_eternal'],
  stars: 2,
  rarity: 'legendary',
});
