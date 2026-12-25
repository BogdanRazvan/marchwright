import { defineCharacter } from '../define';

/** The Sand Warden's third star (spec 0114): his wall spans the field. */
export default defineCharacter({
  id: 'sandstorm_lord',
  name: 'Sandstorm Lord',
  faction: 'sultanate',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    // Gold scale, a great turban with a jewel, a turquoise cape, a scimitar and a gilded shield.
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
    hue: 28,
    accentHue: 174,
    tone: 0.7,
    gild: true,
    color: '#b98f55',
    height: 1.04,
    projectile: null,
    feel: { weight: 1.1, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.05, torso: 1.34, arms: 1.24, bulk: 1.32, hips: 1.14, hunch: 0.04 },
      head: {
        shape: 'square',
        skin: '#7e5638',
        nose: 'broad',
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'shaved',
        hairColor: '#28221e',
        beard: 'long',
        headwear: 'turban',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'sash', color: '#e0b050' },
        { piece: 'pauldrons', color: '#e0b050' },
        { piece: 'belt', color: '#5e4422' },
        { piece: 'mantle', color: '#2fb2b0' },
      ],
    },
  },
  stats: {
    maxHp: 4910, // health
    armor: 76, // reduces physical damage (basic attacks, bleed)
    magicResist: 44, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 254, // per basic attack
    attackSpeed: 0.72, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 25, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sand_wall_sandstorm_lord',
      name: 'Sand Wall',
      description:
        'A sand wall as wide as the field [shield:stops enemy ranged attacks] for [time:{0.0}s]; shooters [weak:attack {-0.0.onBlock.0.buff.stats.pct.attackSpeed}% slower] for [time:{0.0.onBlock.0}s]. When it falls, enemies by it are [stun:stunned {0.0.onFall.0}s].',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'sandWall',
              width: 0,
              durationSec: 4,
              onFall: [{ type: 'stun', durationSec: 1 }],
              onBlock: [
                {
                  type: 'buff',
                  buff: {
                    id: 'sand_slow',
                    durationSec: 3,
                    stats: { pct: { attackSpeed: -30 } },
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
