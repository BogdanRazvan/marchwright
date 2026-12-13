import { defineCharacter } from '../define';

/** The Hearth Witch's familiar (spec 0115): a quick black cat that pounces where its witch points. */
export default defineCharacter({
  id: 'black_cat',
  name: 'Black Cat',
  faction: 'coven',
  styles: ['dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    // The hidden stand-in model: a small crouched figure. The game shows the drawn cat.
    body: 'Rogue',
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
    hue: 275,
    accentHue: null,
    tone: 0.2,
    gild: false,
    color: '#2a2034',
    height: 0.6,
    projectile: null,
    feel: { weight: 0.4, impact: '#c8a4ee', debris: 'shadow' },
    figure: {
      build: { head: 0.7, legs: 1.3, torso: 1.0, arms: 0.85, bulk: 0.75, hips: 0.8, hunch: 0.45 },
      head: {
        shape: 'round',
        skin: '#221a2a',
        nose: 'small',
        eyes: 'glow',
        eyeColor: '#c890ff',
        ears: 'pointed',
        hair: 'bald',
      },
      garb: [{ piece: 'beads', color: '#cfc2a0' }],
    },
  },
  stats: {
    maxHp: 420, // health
    armor: 12, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2.4, // cells per second
    turnSpeed: 720, // degrees per second (quick)
    attackDamage: 30, // per basic attack
    attackSpeed: 1.0, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'cat_claws',
      name: 'Claws',
      description: 'A familiar: it fights with its claws, and leaps where its witch points.',
      headline: 'Quick and sharp',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
