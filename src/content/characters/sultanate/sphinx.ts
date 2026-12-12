import { defineCharacter } from '../define';

/** The Sultanate's guardian (spec 0114): a lion with a woman's face, who drains the enemy's spells. */
export default defineCharacter({
  id: 'sphinx',
  name: 'Sphinx',
  faction: 'sultanate',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // The hidden stand-in model. The game shows the drawn sphinx: a lion body, a striped headdress.
    body: 'Barbarian',
    props: [],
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
    hue: 42,
    accentHue: null,
    tone: 0.7,
    gild: false,
    color: '#d8b070',
    height: 1.15,
    projectile: null,
    feel: { weight: 1.3, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.6, legs: 1.35, torso: 1.4, arms: 1.1, bulk: 1.35, hips: 1.25, hunch: 0.4 },
      head: {
        shape: 'round',
        skin: '#d8b070',
        nose: 'broad',
        eyes: 'dots',
        hair: 'mane',
        hairColor: '#2fb2b0',
        headwear: 'bandana',
        headwearColor: '#2fb2b0',
      },
      garb: [{ piece: 'collar', color: '#e0b050' }],
    },
  },
  stats: {
    maxHp: 1040, // health
    armor: 45, // reduces physical damage (basic attacks, bleed)
    magicResist: 45, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 72, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'pounce',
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
        'Every [time:{0.intervalSec}s] she drains [stun:all the mana] of the enemy holding the most.',
      headline: 'Steals their spells',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 8,
          steps: [
            {
              target: { kind: 'mostMana', team: 'enemies', count: 1 },
              effects: [{ type: 'drainMana', pct: 100 }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['great_sphinx'],
  stars: 1,
  rarity: 'legendary',
});
