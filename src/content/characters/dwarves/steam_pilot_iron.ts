import { defineCharacter } from '../define';

/** The Iron Juggernaut's driver, out of his machine (spec 0112) */
export default defineCharacter({
  id: 'steam_pilot_iron',
  name: 'Steam Pilot',
  faction: 'dwarves',
  styles: ['dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Axe'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    tone: 0.8,
    gild: false,
    color: '#c9853e',
    height: 0.8,
    projectile: null,
    feel: { weight: 1, impact: '#ffcf8a', debris: 'holy' },
    figure: {
      build: { head: 0.58, legs: 1.3, torso: 1, arms: 1, bulk: 1.1, hips: 1.1, hunch: 0 },
      head: {
        shape: 'broad',
        skin: '#b98a6a',
        nose: 'hook',
        brow: 0.8,
        hair: 'long',
        hairColor: '#c8c0b4',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#c9853e',
      },
      garb: [
        { piece: 'bracers', color: '#c9853e' },
        { piece: 'belt', color: '#4a3020' },
      ],
    },
  },
  stats: {
    maxHp: 1400, // health
    armor: 26, // reduces physical damage (basic attacks, bleed)
    magicResist: 18, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 215, // per basic attack
    attackSpeed: 0.85, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'steam_pilot_iron_wrench',
      name: 'Wrench',
      description: 'Out of his machine: he only fights with his wrench.',
      headline: 'Fights on foot',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'unique',
});
