import { defineCharacter } from '../define';

/** The top of the Ringmaster line (spec 0119): the enemies around the newcomer are stunned too, and an encore every second skill. */
export default defineCharacter({
  id: 'master_of_ceremonies',
  name: 'Master of Ceremonies',
  faction: 'circus',
  class: 'mystic',
  styles: ['disabler', 'support'],
  pool: 'player',
  cost: 20,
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
    tone: 0.55,
    gild: true,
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
        head: 0.48,
        legs: 2.05,
        torso: 1.35,
        arms: 1.15,
        bulk: 1.2,
        hips: 1.1,
        hunch: 0.0,
      },
      head: {
        shape: 'gaunt',
        skin: '#c8946a',
        nose: 'long',
        eyes: 'slits',
        hair: 'short',
        hairColor: '#f4f0e8',
        beard: 'forked',
        headwear: 'crown',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#d0345a',
        },
        {
          piece: 'collar',
          color: '#e0b050',
        },
        {
          piece: 'tabard',
          color: '#1a1420',
        },
        {
          piece: 'chains',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 4815,
    armor: 42,
    magicResist: 50,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 219,
    attackSpeed: 0.78,
    range: 3,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'change_of_act_master_of_ceremonies',
      name: 'Change of Act',
      description:
        'Swaps the farthest enemy with your front ally for [magic:{0.1.amount.pct.value}% attack damage] and a [stun:{0.2}s stun]. Enemies near it get a [stun:{1.0}s stun], allies a [shield:{2.0.amount.pct.value}% max health shield].',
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
            team: 'enemies',
            max: 9,
          },
          effects: [
            {
              type: 'stun',
              durationSec: 1,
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
      description: 'Every {0.everyN}nd skill your team casts, the caster gets [buff:{0.0.0} mana] back.',
      triggers: [
        {
          trigger: 'onTeamCast',
          everyN: 2,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});
