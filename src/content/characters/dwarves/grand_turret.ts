import { defineCharacter } from '../define';

/** The Grand Artificer's machine: plated, two heavy barrels (spec 0112) */
export default defineCharacter({
  id: 'grand_turret',
  name: 'Grand Turret',
  faction: 'dwarves',
  styles: ['dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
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
    hue: 40,
    accentHue: null,
    tone: 0.7,
    gild: false,
    color: '#c9853e',
    height: 0.76,
    projectile: 'ball',
    feel: { weight: 1.8, impact: '#ffb060', debris: 'holy' },
    figure: {
      build: { head: 0.55, legs: 1.3, torso: 1, arms: 0.9, bulk: 1.4, hips: 1.3, hunch: 0.3 },
      head: { shape: 'dome', skin: '#8a5324', eyes: 'visor', nose: 'snout', eyeColor: '#ffd08a' },
      garb: [{ piece: 'pauldrons', color: '#c9853e' }],
    },
  },
  stats: {
    maxHp: 700, // health
    armor: 25, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 0, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 68, // per basic attack
    attackSpeed: 1.5, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'grand_turret_idle',
      name: 'Clockwork',
      description: 'Never moves, casts nothing.',
      headline: 'Stands still',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'rare',
});
