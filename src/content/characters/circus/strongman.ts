import { defineCharacter } from '../define';

/** The Carnival's common strongman (spec 0119): throws one enemy onto another. */
export default defineCharacter({
  id: 'strongman',
  name: 'Strongman',
  faction: 'circus',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: [],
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
    tone: 0.8,
    gild: false,
    color: '#b8283a',
    height: 1.1500000000000001,
    projectile: null,
    feel: {
      weight: 1.4000000000000001,
      impact: '#ffd27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 1.7,
        torso: 1.25,
        arms: 1.25,
        bulk: 1.4,
        hips: 1.05,
        hunch: 0.05,
      },
      head: {
        shape: 'square',
        skin: '#e8b890',
        nose: 'broad',
        brow: 0.5,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'bald',
        hairColor: '#2a1a10',
        beard: 'mustache',
      },
      garb: [
        {
          piece: 'belt',
          color: '#e0b050',
        },
        {
          piece: 'bracers',
          color: '#b8283a',
        },
      ],
    },
  },
  stats: {
    maxHp: 820,
    armor: 30,
    magicResist: 14,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 52,
    attackSpeed: 0.75,
    range: 1,
    maxMana: 80,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'human_cannonball',
      name: 'Human Cannonball',
      headline: 'Throws enemies',
      description:
        'Throws his target for [dmg:{0.0}]; a foe that hits another: both take [dmg:{0.1.slam.0}], [stun:{0.1.slam.1}s stun].',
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
  upgrade: ['iron_strongman'],
  stars: 1,
  rarity: 'common',
});
