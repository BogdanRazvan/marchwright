import { defineCharacter } from '../define';

/** The Sultanate's schemer (spec 0114): a whisper turns the enemy's strongest to your side. */
export default defineCharacter({
  id: 'grand_vizier',
  name: 'Grand Vizier',
  faction: 'sultanate',
  class: 'herald',
  styles: ['disabler', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // A plum robe over sand, a tall turquoise turban, a pointed beard, a wand and a cape.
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
    accentHue: 180,
    tone: 0.55,
    gild: false,
    color: '#6a3a8a',
    height: 1.05,
    projectile: 'orb',
    feel: { weight: 0.7, impact: '#d0a0f0', debris: 'arcane' },
    figure: {
      build: { head: 0.5, legs: 2.1, torso: 1.05, arms: 0.95, bulk: 0.8, hips: 0.9, hunch: 0.25 },
      head: {
        shape: 'gaunt',
        skin: '#a8774e',
        nose: 'long',
        eyes: 'slits',
        hair: 'bald',
        beard: 'goatee',
        headwear: 'turban',
        headwearColor: '#2fb2b0',
      },
      garb: [
        { piece: 'robe', color: '#5a2a70' },
        { piece: 'sash', color: '#e0bd7a' },
      ],
    },
  },
  stats: {
    maxHp: 1077, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 64, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'command',
      name: 'Whispered Command',
      description:
        'Whispers to the enemy with the most stars (never a boss or a summon), which then [stun:fights for you for {0.0}s].',
      steps: [
        {
          target: { kind: 'mostStars', team: 'enemies', duellable: true },
          effects: [{ type: 'charm', durationSec: 3 }],
        },
      ],
    },
  },
  upgrade: ['shadow_vizier'],
  stars: 1,
  rarity: 'legendary',
});
