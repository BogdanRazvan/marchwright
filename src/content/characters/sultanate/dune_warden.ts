import { defineCharacter } from '../define';

/** The Sand Warden's second star (spec 0114): whoever shoots into his wall has the armor blasted off. */
export default defineCharacter({
  id: 'dune_warden',
  name: 'Dune Warden',
  faction: 'sultanate',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    // A sand coat, gold pauldrons, a turquoise cape, a scimitar and a round shield.
    body: 'Knight',
    props: ['1H_Sword', 'Round_Shield', 'Knight_Cape'],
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
    hue: 30,
    accentHue: 176,
    tone: 0.7,
    gild: false,
    color: '#b98f55',
    height: 1.04,
    projectile: null,
    feel: { weight: 1.1, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.0, torso: 1.32, arms: 1.22, bulk: 1.28, hips: 1.12, hunch: 0.05 },
      head: {
        shape: 'square',
        skin: '#7e5638',
        nose: 'broad',
        jaw: 'strong',
        eyes: 'dots',
        hair: 'shaved',
        hairColor: '#28221e',
        beard: 'full',
        headwear: 'turban',
        headwearColor: '#e0bd7a',
      },
      garb: [
        { piece: 'sash', color: '#2fb2b0' },
        { piece: 'pauldrons', color: '#e0b050' },
        { piece: 'belt', color: '#5e4422' },
      ],
    },
  },
  stats: {
    maxHp: 2190, // health
    armor: 58, // reduces physical damage (basic attacks, bleed)
    magicResist: 34, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 118, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sand_wall_dune_warden',
      name: 'Sand Wall',
      description:
        'Raises a sand wall {0.0.width} cells wide in front of him for [time:{0.0}s]. It [shield:stops enemy ranged attacks], not skills, and the shooter [weak:loses {-0.0.onBlock.0.buff.stats.flat.armor} armor] for [time:{0.0.onBlock.0}s].',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'sandWall',
              width: 3,
              durationSec: 3,
              onBlock: [
                {
                  type: 'buff',
                  buff: {
                    id: 'sandblasted',
                    durationSec: 3,
                    stats: { flat: { armor: -30 } },
                    stacking: 'refresh',
                  },
                },
              ],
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
        'Every {0.everyN}rd attack he takes, he sinks into the sand for [time:{0.0.0}s]: enemies [shield:cannot target or hurt him].',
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
  upgrade: ['sandstorm_lord'],
  stars: 2,
  rarity: 'rare',
});
