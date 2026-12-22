import { defineCharacter } from '../define';

/** The Dragon Cult's rare summoner (spec 0122): a hoard digger with a crew of kobolds. */
export default defineCharacter({
  id: 'kobold_digger',
  name: 'Kobold Digger',
  faction: 'cult',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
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
    hue: 40,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#a8321f',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#d2a43a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.64,
        legs: 1.4,
        torso: 1.05,
        arms: 1.05,
        bulk: 0.85,
        hips: 0.9,
        hunch: 0.35,
      },
      head: {
        shape: 'long',
        skin: '#b0703a',
        nose: 'snout',
        brow: 0.6,
        eyes: 'dots',
        eyeColor: '#f0c040',
        ears: 'big',
        hair: 'bald',
        headwear: 'bandana',
        headwearColor: '#a8321f',
      },
      garb: [
        {
          piece: 'satchel',
          color: '#7a4e30',
        },
        {
          piece: 'belt',
          color: '#4a4542',
        },
      ],
    },
  },
  stats: {
    maxHp: 508,
    armor: 10,
    magicResist: 18,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 29,
    attackSpeed: 0.7,
    range: 3,
    maxMana: 80,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'dig_up',
      name: 'Dig Up',
      description:
        'Digs up {0.0.count} kobold to fight for him. Its hits feed the egg. He can have at most {0.0.max} living kobolds, counting those from Tunnel Crew.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'kobold',
              count: 1,
              max: 2,
              full: [],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'tunnel_crew',
      name: 'Tunnel Crew',
      role: 'Never digs alone.',
      description:
        'Starts each fight with {0.0.0.count} kobold, whose hits feed the egg. It counts toward the limit of Dig Up.',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'summon',
                  unit: 'kobold',
                  count: 1,
                  max: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['kobold_chief'],
  stars: 1,
  rarity: 'rare',
});
