import { defineCharacter } from '../define';

/** The Blood Shaman, a step up (spec 0117): the totem heals. */
export default defineCharacter({
  id: 'skull_seer',
  name: 'Skull Seer',
  faction: 'orcs',
  class: 'herald',
  styles: ['support', 'summoner'],
  pool: 'player',
  cost: 6,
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
    tone: 0.65,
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
        head: 0.5,
        legs: 1.9,
        torso: 1.15,
        arms: 1.05,
        bulk: 0.95,
        hips: 1.0,
        hunch: 0.35,
      },
      head: {
        shape: 'long',
        skin: '#6f8a52',
        nose: 'long',
        brow: 0.6,
        eyes: 'hollow',
        ears: 'big',
        hair: 'long',
        hairColor: '#b0b0b0',
        headwear: 'skullcap',
        headwearColor: '#d8d0bc',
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
        {
          piece: 'vials',
          color: '#8a2a1a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1690,
    armor: 16,
    magicResist: 26,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 98,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 85,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'blood_totem_skull_seer',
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
  upgrade: ['spirit_caller'],
  stars: 2,
  rarity: 'rare',
});
