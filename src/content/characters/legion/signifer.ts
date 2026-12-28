import { defineCharacter } from '../define';

/** The Legion's standard bearer (spec 0116): a standard the line forms around. */
export default defineCharacter({
  id: 'signifer',
  name: 'Signifer',
  faction: 'legion',
  class: 'herald',
  styles: ['support', 'summoner'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Staff', 'Knight_Cape'],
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
    hue: 15,
    accentHue: 45,
    tone: 0.7,
    gild: false,
    color: '#a8323a',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.1,
      impact: '#f2c27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 2.0,
        torso: 1.1,
        arms: 1.0,
        bulk: 0.9,
        hips: 0.95,
        hunch: 0.0,
      },
      head: {
        shape: 'long',
        skin: '#d9a77e',
        nose: 'small',
        eyes: 'dots',
        hair: 'bun',
        hairColor: '#3a2418',
        headwear: 'laurel',
        headwearColor: '#c9a24a',
      },
      garb: [
        {
          piece: 'banner',
          color: '#a8323a',
        },
        {
          piece: 'mantle',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 728,
    armor: 12,
    magicResist: 20,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 45,
    attackSpeed: 0.7,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'raise_standard',
      name: 'Raise the Standard',
      description:
        'Plants a standard that makes allies near it [buff:attack faster] (max {0.0.max} summon at once). If hers still stands, [heal:heals it for {0.0.full.0.amount.pct.value}% of its max HP] instead.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'legion_standard',
              count: 1,
              max: 1,
              full: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'targetMaxHp',
                      value: 50,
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
      id: 'rally',
      name: 'Rally',
      role: 'Keeps the men around her in step.',
      description:
        'Every [time:{triggers.0.intervalSec}s], she and allies next to her gain [buff:{0.0.0} mana].',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 1,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'allies',
              },
              effects: [
                {
                  type: 'gainMana',
                  amount: {
                    flat: 4,
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['aquilifer'],
  stars: 1,
  rarity: 'rare',
});
