import { defineCharacter } from '../define';

/** The Grand Vizier's third star (spec 0114): the enemy he turns stays turned. */
export default defineCharacter({
  id: 'vizier_of_night',
  name: 'Vizier of Night',
  faction: 'sultanate',
  class: 'mystic',
  styles: ['disabler', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 20,
  unlocked: true,
  looks: {
    // Night black and gold, a towering turban with a crescent, a forked beard, a gilded staff.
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
    hue: 289,
    accentHue: 184,
    tone: 0.55,
    gild: true,
    color: '#6a3a8a',
    height: 1.05,
    projectile: 'orb',
    feel: { weight: 0.7, impact: '#d0a0f0', debris: 'arcane' },
    figure: {
      build: { head: 0.5, legs: 2.2, torso: 1.08, arms: 0.98, bulk: 0.84, hips: 0.92, hunch: 0.3 },
      head: {
        shape: 'gaunt',
        skin: '#a8774e',
        nose: 'hook',
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        hair: 'bald',
        beard: 'long',
        headwear: 'turban',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'robe', color: '#14121c' },
        { piece: 'sash', color: '#e0b050' },
        { piece: 'mantle', color: '#5a2a70' },
        { piece: 'collar', color: '#e0b050' },
      ],
    },
  },
  stats: {
    maxHp: 6880, // health
    armor: 32, // reduces physical damage (basic attacks, bleed)
    magicResist: 48, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 344, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 190, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'command_vizier_of_night',
      name: 'Whispered Command',
      description:
        'Steals the [buff:buffs] of the enemy with the most stars (no boss or summon) and makes it [stun:fight for you until it dies]. Its killer then fights for you for [time:{0.1.killerSec}s].',
      steps: [
        {
          target: { kind: 'mostStars', team: 'enemies', duellable: true },
          effects: [{ type: 'stealBuffs' }, { type: 'charm', durationSec: 0, killerSec: 4 }],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});
