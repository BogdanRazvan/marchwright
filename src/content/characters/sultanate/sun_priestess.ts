import { defineCharacter } from '../define';

/** The Sultanate's healer (spec 0114): a ray of sun that burns enemies and mends an ally. */
export default defineCharacter({
  id: 'sun_priestess',
  name: 'Sun Priestess',
  faction: 'sultanate',
  class: 'mystic',
  styles: ['support', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  attackDamageType: 'magic',
  looks: {
    // A sand robe, a gold sun disc on her brow, a sun staff.
    body: 'Mage',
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
    hue: 46,
    accentHue: 180,
    tone: 0.9,
    gild: false,
    color: '#f0c060',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.7, impact: '#fff2b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.05, torso: 1.12, arms: 1.0, bulk: 0.85, hips: 0.95, hunch: 0 },
      head: {
        shape: 'round',
        skin: '#a8784e',
        nose: 'small',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#28221e',
        headwear: 'circlet',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'robe', color: '#e0bd7a' },
        { piece: 'sash', color: '#2fb2b0' },
        { piece: 'beads', color: '#e0b050' },
      ],
    },
  },
  stats: {
    maxHp: 810, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 48, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 10, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sunflare',
      name: 'Sunflare',
      description:
        'A ray through her target: each enemy on it takes [magic:{0.0}] and {0.1.stacks} [burn:burns of {0.1}/s]. Her most hurt ally [heal:heals {1.0}].',
      headline: 'A ray of sun',
      steps: [
        {
          target: { kind: 'line', team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { pct: { of: 'selfAttackDamage', value: 110 } } },
            { type: 'ailment', element: 'fire', dps: { flat: 10 }, stacks: 2 },
          ],
        },
        {
          target: { kind: 'lowest', team: 'allies', by: 'hpPct', includeSelf: true },
          effects: [{ type: 'heal', amount: { pct: { of: 'selfAttackDamage', value: 220 } } }],
        },
      ],
    },
    passive: {
      id: 'noon',
      name: 'Noon',
      role: 'Heals, and what she heals past full stays as a shield.',
      description:
        'Healing she gives past full health becomes a [shield:shield] for [time:{overflowShieldSec}s].',
      headline: 'Light that lingers',
      overflowShieldSec: 4,
    },
  },
  upgrade: ['solar_oracle'],
  stars: 1,
  rarity: 'rare',
});
