import { defineCharacter } from '../define';

/** The Boarcaller's summon: a tusked boar that fights in melee and, as an elven beast, marks prey. */
export default defineCharacter({
  id: 'wild_boar',
  name: 'Wild Boar',
  faction: 'elves',
  styles: ['tank', 'dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    // The hidden stand-in model: a hunched, snouted figure. The game shows the drawn boar.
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
    hue: 25,
    accentHue: null,
    tone: 0.6,
    gild: false,
    color: '#6a9a58',
    height: 0.9,
    projectile: null,
    feel: { weight: 1.2, impact: '#d8f5b0', debris: 'nature' },
    figure: {
      build: { head: 0.7, legs: 1.3, torso: 1.3, arms: 0.9, bulk: 1.4, hips: 1.3, hunch: 0.45 },
      head: {
        shape: 'long',
        skin: '#5e4a36',
        nose: 'snout',
        brow: 1,
        eyes: 'glow',
        eyeColor: '#ff6a2a',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#28221e',
      },
      garb: [{ piece: 'mantle', color: '#443a32' }],
    },
  },
  stats: {
    maxHp: 600, // health
    armor: 25, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 38, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'boar_tusks',
      name: 'Boar Tusks',
      description: 'A wild beast: it only fights with its tusks.',
      headline: 'Sharp tusks',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
