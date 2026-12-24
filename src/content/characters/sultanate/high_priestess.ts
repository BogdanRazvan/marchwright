import { defineCharacter } from '../define';

/** The Sun Priestess's third star (spec 0114): two rays, crossing. */
export default defineCharacter({
  id: 'high_priestess',
  name: 'High Priestess',
  faction: 'sultanate',
  class: 'mystic',
  styles: ['support', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  attackDamageType: 'magic',
  looks: {
    // White and gold robes, a tall sun crown, a gilded staff.
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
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
    hue: 50,
    accentHue: 184,
    tone: 0.9,
    gild: true,
    color: '#f0c060',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.7, impact: '#fff2b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.15, torso: 1.16, arms: 1.02, bulk: 0.88, hips: 0.98, hunch: 0 },
      head: {
        shape: 'round',
        skin: '#a8784e',
        nose: 'small',
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        hair: 'bun',
        hairColor: '#28221e',
        headwear: 'crown',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'robe', color: '#f2ead6' },
        { piece: 'sash', color: '#e0b050' },
        { piece: 'beads', color: '#2fb2b0' },
        { piece: 'mantle', color: '#e0b050' },
      ],
    },
  },
  stats: {
    maxHp: 2954, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 34, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 160, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sunflare_high_priestess',
      name: 'Sunflare',
      description:
        "Rays hit her target's line and the most hurt enemy's row: [magic:{0.0}], [burn:{0.1.perSec}] for [time:{0.1.durationSec}s], [weak:{0.2.buff.stats.flat.missChance%} misses] for [time:{0.2}s]. The most hurt ally [heal:heals {1.0.amount.pct.value}%].",
      steps: [
        {
          target: { kind: 'line', team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { pct: { of: 'selfAttackDamage', value: 130 } } },
            { type: 'ailment', element: 'fire', dps: { flat: 40 }, stacks: 2 },
            {
              type: 'buff',
              buff: {
                id: 'blinded',
                durationSec: 3,
                stats: { flat: { missChance: 0.3 } },
                stacking: 'refresh',
              },
            },
          ],
        },
        {
          target: { kind: 'lowest', team: 'allies', by: 'hpPct', includeSelf: true },
          effects: [{ type: 'heal', amount: { pct: { of: 'selfAttackDamage', value: 260 } } }],
        },
        {
          target: { kind: 'row', team: 'enemies', max: 5 },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { pct: { of: 'selfAttackDamage', value: 130 } } },
            { type: 'ailment', element: 'fire', dps: { flat: 40 }, stacks: 2 },
            {
              type: 'buff',
              buff: {
                id: 'blinded',
                durationSec: 3,
                stats: { flat: { missChance: 0.3 } },
                stacking: 'refresh',
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'noon',
      name: 'Noon',
      role: 'Heals, and what she heals past full stays as a shield.',
      description:
        'Healing she gives past full health becomes a [shield:shield] for [time:{overflowShieldSec}s].',
      overflowShieldSec: 4,
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
