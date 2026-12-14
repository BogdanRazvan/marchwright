import { defineCharacter } from '../define';

/** The top of the Strongman line (spec 0119): throws everyone around him at once. */
export default defineCharacter({
  id: 'titan_of_the_ring',
  name: 'Titan of the Ring',
  faction: 'circus',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Barbarian_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: '2H_Melee_Attack_Spin',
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
    hue: 350,
    accentHue: 40,
    tone: 0.64,
    gild: true,
    color: '#b8283a',
    height: 1.25,
    projectile: null,
    feel: {
      weight: 1.6,
      impact: '#ffd27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.46,
        legs: 1.8,
        torso: 1.35,
        arms: 1.35,
        bulk: 1.45,
        hips: 1.15,
        hunch: 0.12,
      },
      head: {
        shape: 'broad',
        skin: '#c88a5a',
        nose: 'hook',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'mohawk',
        hairColor: '#b8283a',
        beard: 'full',
        headwear: 'laurel',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'belt',
          color: '#e0b050',
        },
        {
          piece: 'mantle',
          color: '#b8283a',
        },
        {
          piece: 'bracers',
          color: '#e0b050',
        },
        {
          piece: 'collar',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 3150,
    armor: 62,
    magicResist: 32,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 190,
    attackSpeed: 0.78,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'human_cannonball_titan_of_the_ring',
      name: 'Human Cannonball',
      headline: 'Throws enemies',
      description:
        'Throws all foes beside him for [dmg:{0.0}]; a foe that hits another: both take [dmg:{0.1.slam.0}], [stun:{0.1.slam.1}s stun]. [shield:Shield {1.0}].',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 100,
                },
              },
            },
            {
              type: 'knockback',
              cells: 3,
              stunIfBlocked: 1,
              slam: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 140,
                    },
                  },
                },
                {
                  type: 'stun',
                  durationSec: 1.25,
                },
              ],
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'selfMaxHp',
                  value: 15,
                },
              },
              durationSec: 4,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'look_at_me',
      name: 'Look at Me!',
      role: 'Calls the enemies around him to fight him.',
      headline: 'Taunts the crowd',
      description:
        'Every [time:{0.intervalSec}s] he [stun:taunts] the enemies next to him for [time:{0.0.0}s].',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 6,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'enemies',
              },
              effects: [
                {
                  type: 'taunt',
                  durationSec: 2,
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
  rarity: 'common',
});
