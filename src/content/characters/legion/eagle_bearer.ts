import { defineCharacter } from '../define';

/** The Signifer line at 3 stars (spec 0116): the eagle stuns as it lands. */
export default defineCharacter({
  id: 'eagle_bearer',
  name: 'Eagle Bearer',
  faction: 'legion',
  class: 'herald',
  styles: ['support', 'summoner'],
  pool: 'player',
  cost: 16,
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
    tone: 0.8,
    gild: true,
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
        head: 0.5,
        legs: 2.1,
        torso: 1.2,
        arms: 1.1,
        bulk: 1.05,
        hips: 1.0,
        hunch: 0.0,
      },
      head: {
        shape: 'square',
        skin: '#b88460',
        nose: 'broad',
        eyes: 'glow',
        eyeColor: '#f2c27a',
        hair: 'mane',
        hairColor: '#c8a060',
        headwear: 'feather',
        headwearColor: '#f2ead6',
      },
      garb: [
        {
          piece: 'banner',
          color: '#c9a24a',
        },
        {
          piece: 'shoulderCape',
          color: '#a8323a',
        },
        {
          piece: 'gorget',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2780,
    armor: 20,
    magicResist: 34,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 156,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'raise_standard_eagle_bearer',
      name: 'Raise the Standard',
      description:
        'Plants a standard that [buff:speeds up] and [buff:toughens] allies near it (max {0.0.max} summon at once). If hers still stands, [heal:heals it for {0.0.full.0.amount.pct.value}%] instead.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'eagle_standard',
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
        'Every [time:{triggers.0.intervalSec}s], she and allies next to her gain [buff:{0.0.0} mana]. The first time her standard falls, she raises another at once.',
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
        {
          trigger: 'onSummonDeath',
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'summon', unit: 'eagle_standard', count: 1, max: 1 }],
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
