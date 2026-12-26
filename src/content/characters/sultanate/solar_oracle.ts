import { defineCharacter } from '../define';

/** The Sun Priestess's second star (spec 0114): her ray also blinds. */
export default defineCharacter({
  id: 'solar_oracle',
  name: 'Solar Oracle',
  faction: 'sultanate',
  class: 'mystic',
  styles: ['support', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  attackDamageType: 'magic',
  looks: {
    // A turquoise robe, a gold veil over the eyes, a cape, a sun staff.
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
    hue: 48,
    accentHue: 182,
    tone: 0.9,
    gild: false,
    color: '#f0c060',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.7, impact: '#fff2b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.1, torso: 1.14, arms: 1.0, bulk: 0.85, hips: 0.96, hunch: 0 },
      head: {
        shape: 'round',
        skin: '#a8784e',
        nose: 'small',
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        hair: 'braid',
        hairColor: '#28221e',
        headwear: 'circlet',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'robe', color: '#2fb2b0' },
        { piece: 'sash', color: '#e0bd7a' },
        { piece: 'beads', color: '#e0b050' },
      ],
    },
  },
  stats: {
    maxHp: 1720, // health
    armor: 14, // reduces physical damage (basic attacks, bleed)
    magicResist: 26, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 103, // per basic attack
    attackSpeed: 0.72, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 15, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sunflare_solar_oracle',
      name: 'Sunflare',
      description:
        'A ray hits enemies in line with her target for [magic:{0.0}], [burn:{0.1.perSec}] for [time:{0.1.durationSec}s] and [weak:{0.2.buff.stats.flat.missChance%} missed attacks] for [time:{0.2}s]. The most hurt ally [heal:heals {1.0.amount.pct.value}%].',
      steps: [
        {
          target: { kind: 'line', team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { pct: { of: 'selfAttackDamage', value: 120 } } },
            { type: 'ailment', element: 'fire', dps: { flat: 22 }, stacks: 2 },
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
          effects: [{ type: 'heal', amount: { pct: { of: 'selfAttackDamage', value: 240 } } }],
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
  upgrade: ['high_priestess'],
  stars: 2,
  rarity: 'rare',
});
