import { defineCharacter } from '../define';

/** The Sultanate's shield (spec 0114): a wall of sand against the enemy's shots. */
export default defineCharacter({
  id: 'sand_warden',
  name: 'Sand Warden',
  faction: 'sultanate',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    // A sand coat over scale, a turquoise turban, a scimitar and a round shield.
    body: 'Knight',
    props: ['1H_Sword', 'Round_Shield'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    hue: 32,
    accentHue: 178,
    tone: 0.7,
    gild: false,
    color: '#b98f55',
    height: 1.04,
    projectile: null,
    feel: { weight: 1.1, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 1.95, torso: 1.3, arms: 1.2, bulk: 1.25, hips: 1.1, hunch: 0.05 },
      head: {
        shape: 'square',
        skin: '#7e5638',
        nose: 'broad',
        jaw: 'strong',
        eyes: 'dots',
        hair: 'shaved',
        hairColor: '#28221e',
        beard: 'mustache',
        headwear: 'turban',
        headwearColor: '#2fb2b0',
      },
      garb: [
        { piece: 'sash', color: '#2fb2b0' },
        { piece: 'pauldrons', color: '#e0bd7a' },
        { piece: 'belt', color: '#5e4422' },
      ],
    },
  },
  stats: {
    maxHp: 880, // health
    armor: 40, // reduces physical damage (basic attacks, bleed)
    magicResist: 25, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 52, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sand_wall',
      name: 'Sand Wall',
      description:
        'Raises a wall of sand {0.0.width} cells wide in front of him for [time:{0.0}s]: enemy shots across it hit the sand.',
      headline: 'A wall of sand',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'sandWall',
              width: 3,
              durationSec: 3,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'shifting_sands',
      name: 'Shifting Sands',
      role: 'Holds the front, and sinks away from the worst of it.',
      description:
        'Every {0.everyN}rd attack he takes, he sinks into the sand: [shield:untouchable] for [time:{0.0.0}s].',
      headline: 'Sinks out of reach',
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          everyN: 3,
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'untouchable', durationSec: 1 }] }],
        },
      ],
    },
  },
  upgrade: ['dune_warden'],
  stars: 1,
  rarity: 'rare',
});
