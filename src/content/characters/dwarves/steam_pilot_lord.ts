import { defineCharacter } from '../define';

/** The Steam Lord's driver, out of his machine (spec 0112) */
export default defineCharacter({
  id: 'steam_pilot_lord',
  name: 'Steam Pilot',
  faction: 'dwarves',
  styles: ['dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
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
    hue: 34,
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
        skin: '#c98e68',
        nose: 'broad',
        brow: 0.4,
        hair: 'long',
        hairColor: '#b85a28',
        beard: 'full',
        headwear: 'skullcap',
        headwearColor: '#a9b4be',
      },
      garb: [
        { piece: 'bracers', color: '#c9853e' },
        { piece: 'belt', color: '#4a3020' },
      ],
    },
  },
  stats: {
    maxHp: 800, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 14, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 105, // per basic attack
    attackSpeed: 0.85, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'steam_pilot_lord_wrench',
      name: 'Wrench',
      description: 'Out of his machine: he only fights with his wrench.',
      headline: 'Fights on foot',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
  },
  upgrade: [],
  stars: 2,
  rarity: 'unique',
});
