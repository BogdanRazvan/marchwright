import { defineCharacter } from '../define';

/** The Sphinx's third star (spec 0114): turned to stone at death, she rises again. */
export default defineCharacter({
  id: 'eternal_sphinx',
  name: 'Eternal Sphinx',
  faction: 'sultanate',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 20,
  unlocked: true,
  looks: {
    // The hidden stand-in model. The game shows the drawn sphinx: white stone and gold, wings spread, a crown.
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
    hue: 38,
    accentHue: null,
    tone: 0.7,
    gild: true,
    color: '#d8b070',
    height: 1.15,
    projectile: null,
    feel: { weight: 1.3, impact: '#f6e2b0', debris: 'holy' },
    figure: {
      build: { head: 0.6, legs: 1.45, torso: 1.5, arms: 1.15, bulk: 1.45, hips: 1.35, hunch: 0.38 },
      head: {
        shape: 'round',
        skin: '#e8dcc4',
        nose: 'broad',
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        hair: 'mane',
        hairColor: '#e0b050',
        headwear: 'crown',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'collar', color: '#e0b050' },
        { piece: 'beads', color: '#e0b050' },
        { piece: 'mantle', color: '#f2ead6' },
      ],
    },
  },
  stats: {
    maxHp: 4830, // health
    armor: 85, // reduces physical damage (basic attacks, bleed)
    magicResist: 75, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 238, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 25, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'pounce_eternal_sphinx',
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
        'Every [time:{0.intervalSec}s] drains [stun:all the mana] of the {0.0.target.count} enemies holding the most. First death: stone for [time:{reassemble.sec}s], then [heal:rises at {reassemble.hpPct}%].',
      headline: 'Stone, then rises',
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
      reassemble: { hits: 6, sec: 4, hpPct: 40, look: 'stone' },
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});
