import { defineCharacter } from '../define';

/** What grows where the World Tree falls. */
export default defineCharacter({
  id: 'oak_sapling',
  name: 'Oak Sapling',
  faction: 'elves',
  styles: ['tank', 'dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    // The hidden stand-in model. The game shows the drawn sapling.
    body: 'Barbarian',
    props: [],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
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
    hue: 90,
    accentHue: null,
    tone: 1,
    gild: false,
    color: '#a8dc7a',
    height: 0.7,
    projectile: null,
    feel: { weight: 1.45, impact: '#d8f5b0', debris: 'nature' },
    figure: {
      build: { head: 0.6, legs: 1.3, torso: 1.1, arms: 1, bulk: 1, hips: 1, hunch: 0.1 },
      head: {
        shape: 'round',
        skin: '#8a6e50',
        nose: 'small',
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        hair: 'wild',
        hairColor: '#a8dc7a',
        headwear: 'laurel',
        headwearColor: '#62a548',
      },
      garb: [{ piece: 'mantle', color: '#a8dc7a' }],
    },
  },
  stats: {
    maxHp: 900, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (very slow)
    attackDamage: 110, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sapling_branches',
      name: 'Young Branches',
      description: 'A wild beast: it only fights with what it was born with.',
      headline: 'Whipping branches',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'common',
});
