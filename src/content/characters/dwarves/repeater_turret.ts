import { defineCharacter } from '../define';

/** The Machinist's machine: two barrels (spec 0112) */
export default defineCharacter({
  id: 'repeater_turret',
  name: 'Repeater Turret',
  faction: 'dwarves',
  styles: ['dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Axe'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Spin',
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
    hue: 36,
    accentHue: null,
    tone: 0.7,
    gild: false,
    color: '#c9853e',
    height: 0.68,
    projectile: 'ball',
    feel: { weight: 1.8, impact: '#ffb060', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 1.3, torso: 1, arms: 0.9, bulk: 1.4, hips: 1.3, hunch: 0.3 },
      head: { shape: 'dome', skin: '#8a5324', eyes: 'glow', eyeColor: '#ffd08a' },
      garb: [{ piece: 'bandolier', color: '#c9853e' }],
    },
  },
  stats: {
    maxHp: 420, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 0, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 42, // per basic attack
    attackSpeed: 1.4, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'repeater_turret_idle',
      name: 'Clockwork',
      description: 'Never moves, casts nothing.',
      headline: 'Stands still',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
  },
  upgrade: [],
  stars: 2,
  rarity: 'rare',
});
