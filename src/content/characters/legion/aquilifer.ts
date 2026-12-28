import { defineCharacter } from '../define';

/** The Signifer, a step up (spec 0116): a standard that heals. */
export default defineCharacter({
  id: 'aquilifer',
  name: 'Aquilifer',
  faction: 'legion',
  class: 'herald',
  styles: ['support', 'summoner'],
  pool: 'player',
  cost: 6,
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
    tone: 0.75,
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
        head: 0.5,
        legs: 2.05,
        torso: 1.15,
        arms: 1.05,
        bulk: 0.95,
        hips: 0.95,
        hunch: 0.0,
      },
      head: {
        shape: 'round',
        skin: '#e8c4a0',
        nose: 'hook',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#5e3e26',
        headwear: 'hood',
        headwearColor: '#6a5a3a',
      },
      garb: [
        {
          piece: 'banner',
          color: '#c9a24a',
        },
        {
          piece: 'mantle',
          color: '#a8323a',
        },
        {
          piece: 'belt',
          color: '#5e4422',
        },
      ],
    },
  },
  stats: {
    maxHp: 1240,
    armor: 16,
    magicResist: 26,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 65,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 15,
  },
  abilities: {
    cast: {
      id: 'raise_standard_aquilifer',
      name: 'Raise the Standard',
      description:
        'Plants a standard that [buff:speeds up] and [buff:toughens] allies near it (max {0.0.max} summon at once). If hers still stands, [heal:heals it for {0.0.full.0.amount.pct.value}% of its max HP] instead.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'aquila_standard',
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
  upgrade: ['eagle_bearer'],
  stars: 2,
  rarity: 'rare',
});
