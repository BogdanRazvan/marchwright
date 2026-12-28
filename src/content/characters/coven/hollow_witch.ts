import { defineCharacter } from '../define';

/** The Hearth Witch at 2 stars (spec 0115): two black cats. */
export default defineCharacter({
  id: 'hollow_witch',
  name: 'Hollow Witch',
  faction: 'coven',
  class: 'mystic',
  styles: ['summoner', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  attackDamageType: 'magic',
  looks: {
    // Thinner and older: a dark cowl, a cat black mantle, slit eyes.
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
    gild: false,
    color: '#b07ae0',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.6, impact: '#c8a4ee', debris: 'shadow' },
    figure: {
      build: { head: 0.55, legs: 1.85, torso: 1.1, arms: 0.95, bulk: 1.0, hips: 1.1, hunch: 0.2 },
      head: {
        shape: 'gaunt',
        skin: '#c8a08a',
        nose: 'long',
        eyes: 'slits',
        hair: 'braid',
        hairColor: '#7a3a2a',
        headwear: 'cowl',
        headwearColor: '#3e1e52',
      },
      garb: [
        { piece: 'robe', color: '#3e1e52' },
        { piece: 'mantle', color: '#2a2034' },
        { piece: 'beads', color: '#cfc2a0' },
      ],
    },
  },
  stats: {
    maxHp: 1080, // health
    armor: 16, // reduces physical damage (basic attacks, bleed)
    magicResist: 26, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 71, // per basic attack
    attackSpeed: 0.72, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 40, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'black_cat_hollow',
      name: 'Black Cat',
      description:
        'Calls black cats (max {0.0.max} summons at once). They leap at the most hexed enemy in reach, and she curses that enemy for [magic:{1.1}].',
      steps: [
        {
          target: { kind: 'self' },
          effects: [{ type: 'summon', unit: 'black_cat', count: 2, max: 2, full: [] }],
        },
        {
          target: { kind: 'mostHexed' },
          effects: [
            { type: 'pounce', unit: 'black_cat', effects: [] },
            { type: 'damage', damageType: 'magic', amount: { pct: { of: 'selfAttackDamage', value: 120 } } },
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
  upgrade: ['mother_of_cats'],
  stars: 2,
  rarity: 'unique',
});
