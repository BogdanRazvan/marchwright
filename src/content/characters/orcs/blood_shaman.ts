import { defineCharacter } from '../define';

/** The Orc Warbands' shaman (spec 0117): a totem that doubles the blood. */
export default defineCharacter({
  id: 'blood_shaman',
  name: 'Blood Shaman',
  faction: 'orcs',
  class: 'herald',
  styles: ['support', 'summoner'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff'],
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
    tone: 0.6,
    gild: false,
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
        head: 0.52,
        legs: 1.85,
        torso: 1.1,
        arms: 1.0,
        bulk: 0.9,
        hips: 1.0,
        hunch: 0.3,
      },
      head: {
        shape: 'gaunt',
        skin: '#86a35a',
        nose: 'hook',
        brow: 0.5,
        eyes: 'glow',
        eyeColor: '#e0402a',
        ears: 'big',
        hair: 'wild',
        hairColor: '#6e6656',
        mask: 'veil',
        maskColor: '#8a2a1a',
      },
      garb: [
        {
          piece: 'robe',
          color: '#5e2a1a',
        },
        {
          piece: 'beads',
          color: '#d8d0bc',
        },
      ],
    },
  },
  stats: {
    maxHp: 954,
    armor: 10,
    magicResist: 20,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 56,
    attackSpeed: 0.7,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'blood_totem',
      name: 'Blood Totem',
      description:
        'Plants a totem (max {0.0.max} summon at once). Each death near it gives every orc a [buff:rage stack]. If it stands, she [heal:heals it for {0.0.full.0.amount.pct.value}% of its max HP] instead.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'blood_totem',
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
      description: 'When any other unit dies, friend or foe, she gains [buff:{0.0.0} mana].',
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
      ],
    },
  },
  upgrade: ['skull_seer'],
  stars: 1,
  rarity: 'rare',
});
