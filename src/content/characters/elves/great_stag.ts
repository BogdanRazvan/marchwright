import { defineCharacter } from '../define';

/** The stag that leads the Lord of the Hunt's beasts. */
export default defineCharacter({
  id: 'great_stag',
  name: 'Great Stag',
  faction: 'elves',
  styles: ['tank', 'dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // The hidden stand-in model. The game shows the drawn stag.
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
    hue: 40,
    accentHue: null,
    tone: 1,
    gild: false,
    color: '#6a9a58',
    height: 1.15,
    projectile: null,
    feel: { weight: 1.2, impact: '#d8f5b0', debris: 'nature' },
    figure: {
      build: { head: 0.6, legs: 2.2, torso: 1.4, arms: 1, bulk: 1.3, hips: 1.2, hunch: 0.35 },
      head: {
        shape: 'long',
        skin: '#b8905a',
        nose: 'snout',
        brow: 0.5,
        eyes: 'dots',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#4e3a22',
        headwear: 'antlers',
        headwearColor: '#d8d0bc',
      },
      garb: [{ piece: 'mantle', color: '#62a548' }],
    },
  },
  stats: {
    maxHp: 1400, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2.4, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 110, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'stag_antlers',
      name: 'Antlers',
      description: 'A wild beast: it only fights with what it was born with.',
      headline: 'Gores the foe',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
    passive: {
      id: 'stag_charge',
      name: 'Stag Charge',
      role: 'Starts the fight at a run.',
      description: 'Charges the nearest enemy. Its first hit [stun:stuns for {1.0.0}s].',
      headline: 'Charge and stun',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [{ target: { kind: 'nearest', team: 'enemies' }, effects: [{ type: 'dash' }] }],
        },
        {
          trigger: 'onAttackHit',
          oncePerBattle: true,
          steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'stun', durationSec: 1.5 }] }],
        },
      ],
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'common',
});
