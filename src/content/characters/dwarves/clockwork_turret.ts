import { defineCharacter } from '../define';

/** The Tinkerer's machine (spec 0112) */
export default defineCharacter({
  id: 'clockwork_turret',
  name: 'Clockwork Turret',
  faction: 'dwarves',
  styles: ['dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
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
    hue: 32,
    accentHue: null,
    tone: 0.7,
    gild: false,
    color: '#c9853e',
    height: 0.6,
    projectile: 'ball',
    feel: { weight: 1.8, impact: '#ffb060', debris: 'holy' },
    figure: {
      build: { head: 0.45, legs: 1.3, torso: 1, arms: 0.9, bulk: 1.4, hips: 1.3, hunch: 0.3 },
      head: { shape: 'dome', skin: '#8a5324', eyes: 'lens', eyeColor: '#ffd08a' },
      garb: [{ piece: 'belt', color: '#c9853e' }],
    },
  },
  stats: {
    maxHp: 260, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 0, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 26, // per basic attack
    attackSpeed: 1.3, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'clockwork_turret_idle',
      name: 'Clockwork',
      description: 'Never moves, casts nothing.',
      headline: 'Stands still',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'rare',
});
