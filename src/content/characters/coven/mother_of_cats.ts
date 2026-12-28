import { defineCharacter } from '../define';

/** The Hearth Witch at 3 stars (spec 0115): the pounce of her cats stuns. */
export default defineCharacter({
  id: 'mother_of_cats',
  name: 'Mother of Cats',
  faction: 'coven',
  class: 'mystic',
  styles: ['summoner', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  attackDamageType: 'magic',
  looks: {
    // White haired, a bone crown, violet glowing eyes like her cats.
    body: 'Mage',
    props: ['1H_Wand', 'Mage_Cape'],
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
    hue: 285,
    accentHue: 30,
    tone: 0.55,
    gild: true,
    color: '#b07ae0',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.6, impact: '#c8a4ee', debris: 'shadow' },
    figure: {
      build: { head: 0.56, legs: 1.8, torso: 1.15, arms: 1.0, bulk: 1.1, hips: 1.2, hunch: 0.3 },
      head: {
        shape: 'broad',
        skin: '#b88a6e',
        nose: 'hook',
        eyes: 'glow',
        eyeColor: '#c890ff',
        hair: 'long',
        hairColor: '#d8d0c8',
        headwear: 'crown',
        headwearColor: '#cfc2a0',
      },
      garb: [
        { piece: 'robe', color: '#4a2066' },
        { piece: 'mantle', color: '#1e1826' },
        { piece: 'beads', color: '#cfc2a0' },
        { piece: 'sash', color: '#a45ee0' },
      ],
    },
  },
  stats: {
    maxHp: 2680, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 32, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 136, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 55, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'black_cat_mother',
      name: 'Black Cat',
      description:
        'Calls black cats (max {0.0.max} summons at once). They leap at the most hexed enemy, which [stun:must attack a cat for {1.0.effects.0.durationSec}s], and is cursed for [magic:{1.1}].',
      steps: [
        {
          target: { kind: 'self' },
          effects: [{ type: 'summon', unit: 'black_cat', count: 2, max: 2, full: [] }],
        },
        {
          target: { kind: 'mostHexed' },
          effects: [
            { type: 'pounce', unit: 'black_cat', effects: [{ type: 'taunt', durationSec: 2 }] },
            { type: 'damage', damageType: 'magic', amount: { pct: { of: 'selfAttackDamage', value: 200 } } },
          ],
        },
      ],
    },
    passive: {
      id: 'nine_lives',
      name: 'Nine Lives',
      role: 'Her fallen cat comes back.',
      description:
        'When one of her cats dies, its killer [stun:misses {0.1.0.buff.stats.flat.missChance%} of attacks] for [time:{0.1.0.buff.durationSec}s]. The cat comes back next to her after [time:{0.0.0.delaySec}s] if she is still alive.',
      triggers: [
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'summon', unit: 'black_cat', count: 1, max: 2, delaySec: 6 }],
            },
            {
              target: { kind: 'eventSource' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'bad_luck',
                    durationSec: 3,
                    stats: { flat: { missChance: 0.5 } },
                    stacking: 'refresh',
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
  stars: 3,
  rarity: 'unique',
  lineEnds: true,
});
