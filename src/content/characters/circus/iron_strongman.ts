import { defineCharacter } from '../define';

/** The Strongman, a step up (spec 0119): the throw also shields him. */
export default defineCharacter({
  id: 'iron_strongman',
  name: 'Iron Strongman',
  faction: 'circus',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  cost: 4,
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
    tone: 0.72,
    gild: false,
    color: '#b8283a',
    height: 1.2000000000000002,
    projectile: null,
    feel: {
      weight: 1.5,
      impact: '#ffd27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.48,
        legs: 1.75,
        torso: 1.3,
        arms: 1.3,
        bulk: 1.45,
        hips: 1.1,
        hunch: 0.08,
      },
      head: {
        shape: 'broad',
        skin: '#d8a070',
        nose: 'broad',
        brow: 0.7,
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'shaved',
        hairColor: '#1e1612',
        beard: 'forked',
        scar: true,
      },
      garb: [
        {
          piece: 'belt',
          color: '#e0b050',
        },
        {
          piece: 'chains',
          color: '#8a8a92',
        },
        {
          piece: 'bracers',
          color: '#6c7684',
        },
      ],
    },
  },
  stats: {
    maxHp: 1650,
    armor: 46,
    magicResist: 22,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 100,
    attackSpeed: 0.75,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'human_cannonball_iron_strongman',
      name: 'Human Cannonball',
      headline: 'Throws enemies',
      description:
        'Throws his target for [dmg:{0.0}]; a foe that hits another: both take [dmg:{0.1.slam.0}], [stun:{0.1.slam.1}s stun]. [shield:Shield {1.0}].',
      steps: [
        {
          target: {
            kind: 'currentTarget',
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
  upgrade: ['titan_of_the_ring'],
  stars: 2,
  rarity: 'common',
});
