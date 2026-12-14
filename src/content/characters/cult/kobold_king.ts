import { defineCharacter } from '../define';

/** The top of the Kobold Digger line (spec 0122): a tunnel kingdom of kobolds. */
export default defineCharacter({
  id: 'kobold_king',
  name: 'Kobold King',
  faction: 'cult',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['2H_Staff', 'Rogue_Cape'],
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
    hue: 42,
    accentHue: 40,
    tone: 0.72,
    gild: true,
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
        head: 0.66,
        legs: 1.5,
        torso: 1.15,
        arms: 1.1,
        bulk: 0.95,
        hips: 0.95,
        hunch: 0.4,
      },
      head: {
        shape: 'broad',
        skin: '#a0602e',
        nose: 'snout',
        brow: 1.0,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#f0c040',
        ears: 'big',
        hair: 'bald',
        headwear: 'crown',
        headwearColor: '#d2a43a',
      },
      garb: [
        {
          piece: 'satchel',
          color: '#7a4e30',
        },
        {
          piece: 'shoulderCape',
          color: '#a8321f',
        },
        {
          piece: 'collar',
          color: '#d2a43a',
        },
      ],
    },
  },
  stats: {
    maxHp: 4150,
    armor: 26,
    magicResist: 36,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 225,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'dig_up_kobold_king',
      name: 'Dig Up',
      headline: 'Kobolds from the ground',
      description:
        "Digs up {0.0.count} kobolds from the hoard tunnels, up to {0.0.max} of his at once. Each kobold's hits feed the egg.",
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'kobold',
              count: 2,
              max: 4,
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
      headline: 'Brings his kobolds',
      description: 'Brings {0.0.0.count} kobolds into every fight.',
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
                  count: 2,
                  max: 2,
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
  rarity: 'rare',
});
