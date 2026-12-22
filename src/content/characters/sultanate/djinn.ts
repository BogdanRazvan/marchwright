import { defineCharacter } from '../define';

/** The Djinn Binder's djinn (spec 0114): a turquoise spirit that trails off into smoke. */
export default defineCharacter({
  id: 'djinn',
  name: 'Djinn',
  faction: 'sultanate',
  styles: ['dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    // The hidden stand-in model. The game shows the drawn djinn.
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
    hue: 178,
    accentHue: null,
    tone: 0.6,
    gild: false,
    color: '#2fb2b0',
    height: 1.0,
    projectile: null,
    feel: { weight: 0.8, impact: '#8ee6e0', debris: 'arcane' },
    figure: {
      build: { head: 0.55, legs: 1.3, torso: 1.4, arms: 1.3, bulk: 1.2, hips: 0.8, hunch: 0.1 },
      head: {
        shape: 'broad',
        skin: '#2fb2b0',
        nose: 'hook',
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        hair: 'topknot',
        hairColor: '#0e4650',
        beard: 'forked',
      },
      garb: [{ piece: 'bracers', color: '#e0b050' }],
    },
  },
  stats: {
    maxHp: 600, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2.0, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 51, // per basic attack
    attackSpeed: 0.9, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'djinn_idle',
      name: 'Bound',
      description: 'Fights for the unit that bound it, and casts nothing.',
      headline: 'Serves its master',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'unique',
});
