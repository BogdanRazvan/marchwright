import { defineCharacter } from '../define';

/** The Grand Vizier's second star (spec 0114): he takes the turned enemy's buffs as well. */
export default defineCharacter({
  id: 'shadow_vizier',
  name: 'Shadow Vizier',
  faction: 'sultanate',
  class: 'mystic',
  styles: ['disabler', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
  unlocked: true,
  looks: {
    // A black robe with a plum lining, a turquoise turban with a jewel, a long pointed beard, a staff.
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook', 'Mage_Cape'],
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
    hue: 287,
    accentHue: 182,
    tone: 0.55,
    gild: false,
    color: '#6a3a8a',
    height: 1.05,
    projectile: 'orb',
    feel: { weight: 0.7, impact: '#d0a0f0', debris: 'arcane' },
    figure: {
      build: { head: 0.5, legs: 2.15, torso: 1.06, arms: 0.96, bulk: 0.82, hips: 0.9, hunch: 0.28 },
      head: {
        shape: 'gaunt',
        skin: '#a8774e',
        nose: 'hook',
        eyes: 'glow',
        eyeColor: '#d0a0f0',
        hair: 'bald',
        beard: 'forked',
        headwear: 'turban',
        headwearColor: '#5a2a70',
      },
      garb: [
        { piece: 'robe', color: '#1e1a28' },
        { piece: 'sash', color: '#2fb2b0' },
        { piece: 'mantle', color: '#5a2a70' },
      ],
    },
  },
  stats: {
    maxHp: 1830, // health
    armor: 24, // reduces physical damage (basic attacks, bleed)
    magicResist: 38, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 105, // per basic attack
    attackSpeed: 0.72, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'command_shadow_vizier',
      name: 'Whispered Command',
      description:
        'Steals the [buff:buffs] of the enemy with the most stars (never a boss or a summon), then makes it [stun:fight for you for {0.1}s].',
      steps: [
        {
          target: { kind: 'mostStars', team: 'enemies', duellable: true },
          effects: [{ type: 'stealBuffs' }, { type: 'charm', durationSec: 4 }],
        },
      ],
    },
  },
  upgrade: ['vizier_of_night'],
  stars: 2,
  rarity: 'legendary',
});
