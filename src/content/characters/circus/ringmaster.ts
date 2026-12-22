import { defineCharacter } from '../define';

/** The Carnival's ringmaster (spec 0119): calls a change of act and the stage moves. */
export default defineCharacter({
  id: 'ringmaster',
  name: 'Ringmaster',
  faction: 'circus',
  class: 'mystic',
  styles: ['disabler', 'support'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Staff'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Spellcast_Long',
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
    hue: 350,
    accentHue: 45,
    tone: 0.7,
    gild: false,
    color: '#d0345a',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 1.1,
      impact: '#ffd27a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 1.95,
        torso: 1.25,
        arms: 1.1,
        bulk: 1.1,
        hips: 1.05,
        hunch: 0.0,
      },
      head: {
        shape: 'round',
        skin: '#f0c8a0',
        nose: 'long',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#1e1612',
        beard: 'mustache',
        headwear: 'widebrim',
        headwearColor: '#1a1420',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#d0345a',
        },
        {
          piece: 'collar',
          color: '#f2e6c8',
        },
        {
          piece: 'belt',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 1200,
    armor: 24,
    magicResist: 30,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 62,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'change_of_act',
      name: 'Change of Act',
      headline: 'Swaps the stage',
      description: 'The foe farthest back swaps with your front fighter: [magic:{0.1}], [stun:{0.2}s stun].',
      steps: [
        {
          target: {
            kind: 'farthest',
            team: 'enemies',
          },
          effects: [
            {
              type: 'exchange',
            },
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 170,
                },
              },
            },
            {
              type: 'stun',
              durationSec: 1.75,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'encore',
      name: 'Encore',
      role: 'Keeps the show going.',
      headline: 'Mana for his casters',
      description: 'Every {0.everyN}rd skill his side casts, the caster gets {0.0.0} mana back.',
      triggers: [
        {
          trigger: 'onTeamCast',
          everyN: 3,
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'gainMana',
                  amount: {
                    flat: 30,
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['grand_ringmaster'],
  stars: 1,
  rarity: 'legendary',
});
