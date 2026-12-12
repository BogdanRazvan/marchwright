import { defineCharacter } from '../define';

/** The Sphinx's second star (spec 0114): her riddle silences two. */
export default defineCharacter({
  id: 'great_sphinx',
  name: 'Great Sphinx',
  faction: 'sultanate',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
  unlocked: true,
  looks: {
    // The hidden stand-in model. The game shows the drawn sphinx: bigger, wings folded, a gold collar.
    body: 'Barbarian',
    props: ['Barbarian_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Cheer',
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
    hue: 40,
    accentHue: null,
    tone: 0.7,
    gild: false,
    color: '#d8b070',
    height: 1.15,
    projectile: null,
    feel: { weight: 1.3, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.6, legs: 1.4, torso: 1.45, arms: 1.12, bulk: 1.4, hips: 1.3, hunch: 0.4 },
      head: {
        shape: 'round',
        skin: '#d8b070',
        nose: 'broad',
        eyes: 'glow',
        eyeColor: '#8ee6e0',
        hair: 'mane',
        hairColor: '#1a7a80',
        headwear: 'bandana',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'collar', color: '#e0b050' },
        { piece: 'beads', color: '#2fb2b0' },
      ],
    },
  },
  stats: {
    maxHp: 2620, // health
    armor: 65, // reduces physical damage (basic attacks, bleed)
    magicResist: 60, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 142, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'pounce_great_sphinx',
      name: 'Pounce',
      description:
        'Leaps onto the farthest enemy: everyone beside her takes [dmg:{1.0}] and is [stun:stunned {1.1}s].',
      headline: 'Leaps on the archers',
      steps: [
        { target: { kind: 'farthest', team: 'enemies' }, effects: [{ type: 'leap' }] },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 150 } },
            },
            { type: 'stun', durationSec: 1.5 },
          ],
        },
      ],
    },
    passive: {
      id: 'riddle',
      name: 'Riddle',
      role: 'Asks a riddle no caster can answer: their mana is gone.',
      description:
        'Every [time:{0.intervalSec}s] she drains [stun:all the mana] of the {0.0.target.count} enemies holding the most.',
      headline: 'Steals their spells',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 8,
          steps: [
            {
              target: { kind: 'mostMana', team: 'enemies', count: 2 },
              effects: [{ type: 'drainMana', pct: 100 }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['eternal_sphinx'],
  stars: 2,
  rarity: 'legendary',
});
