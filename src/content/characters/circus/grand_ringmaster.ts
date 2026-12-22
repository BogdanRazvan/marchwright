import { defineCharacter } from '../define';

/** The Ringmaster, a step up (spec 0119): his fighters around the newcomer get a shield. */
export default defineCharacter({
  id: 'grand_ringmaster',
  name: 'Grand Ringmaster',
  faction: 'circus',
  class: 'mystic',
  styles: ['disabler', 'support'],
  pool: 'player',
  cost: 8,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Staff', 'Knight_Cape'],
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
    tone: 0.62,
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
        head: 0.5,
        legs: 2.0,
        torso: 1.3,
        arms: 1.1,
        bulk: 1.15,
        hips: 1.1,
        hunch: 0.0,
      },
      head: {
        shape: 'long',
        skin: '#e0b088',
        nose: 'hook',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#28221e',
        beard: 'goatee',
        headwear: 'widebrim',
        headwearColor: '#d0345a',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#d0345a',
        },
        {
          piece: 'collar',
          color: '#e0b050',
        },
        {
          piece: 'shoulderCape',
          color: '#1a1420',
        },
      ],
    },
  },
  stats: {
    maxHp: 2314,
    armor: 32,
    magicResist: 38,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 109,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'change_of_act_grand_ringmaster',
      name: 'Change of Act',
      headline: 'Swaps the stage',
      description:
        'The foe farthest back swaps with your front fighter: [magic:{0.1}], [stun:{0.2}s stun]. Allies by it: [shield:{1.0} shield].',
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
        {
          target: {
            kind: 'area',
            center: 'previous',
            radius: 1,
            team: 'allies',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'selfMaxHp',
                  value: 12,
                },
              },
              durationSec: 4,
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
  upgrade: ['master_of_ceremonies'],
  stars: 2,
  rarity: 'legendary',
});
