import { defineCharacter } from '../define';
import { rage } from '../../traits';

/** The Blood Shaman line at 3 stars (spec 0117): a broken totem enrages the horde. */
export default defineCharacter({
  id: 'spirit_caller',
  name: 'Spirit Caller',
  faction: 'orcs',
  class: 'herald',
  styles: ['support', 'summoner'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Barbarian_Cape'],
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
    hue: 90,
    accentHue: 0,
    tone: 0.7,
    gild: true,
    color: '#5a8a3a',
    height: 1.1,
    projectile: 'orb',
    feel: {
      weight: 1.4,
      impact: '#c8302a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 1.95,
        torso: 1.2,
        arms: 1.1,
        bulk: 1.0,
        hips: 1.05,
        hunch: 0.4,
      },
      head: {
        shape: 'round',
        skin: '#4f7536',
        nose: 'snout',
        brow: 0.7,
        eyes: 'glow',
        eyeColor: '#9ad8ff',
        ears: 'pointed',
        hair: 'bald',
        mask: 'bone',
        maskColor: '#d8d0bc',
        headwear: 'antlers',
        headwearColor: '#6e6656',
      },
      garb: [
        {
          piece: 'robe',
          color: '#5e2a1a',
        },
        {
          piece: 'mantle',
          color: '#6e6656',
        },
        {
          piece: 'beads',
          color: '#d8d0bc',
        },
        {
          piece: 'chains',
          color: '#8a8a8a',
        },
      ],
    },
  },
  stats: {
    maxHp: 4110,
    armor: 18,
    magicResist: 34,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 229,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'blood_totem_spirit_caller',
      name: 'Blood Totem',
      description:
        'Plants a totem (max {0.0.max} summon at once). Allies near it gain [buff:rage stacks]; a death near it gives every orc one. If it stands, [heal:heals it for {0.0.full.0.amount.pct.value}%] instead.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'skull_totem',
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
      id: 'dark_tithe',
      name: 'Dark Tithe',
      role: 'Every death is an offering.',
      description:
        'When any other unit dies, friend or foe, she gains [buff:{0.0.0} mana]. When her totem breaks, every orc gains [buff:{2.0.0.buff.stacks} rage stacks].',
      triggers: [
        {
          trigger: 'onAllyDeath',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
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
        {
          trigger: 'onEnemyDeath',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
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
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: {
                kind: 'all',
                team: 'allies',
                faction: 'orcs',
              },
              effects: [rage(12, undefined, 2)],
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
