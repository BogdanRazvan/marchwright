import { defineCharacter } from '../define';

/** The Lord of the Hunt's boar. */
export default defineCharacter({
  id: 'dire_boar',
  name: 'Dire Boar',
  faction: 'elves',
  styles: ['tank', 'dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // The hidden stand-in model. The game shows the drawn boar.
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
    hue: 5,
    accentHue: null,
    tone: 0.4,
    gild: false,
    color: '#6a9a58',
    height: 1,
    projectile: null,
    feel: { weight: 1.2, impact: '#d8f5b0', debris: 'nature' },
    figure: {
      build: { head: 0.7, legs: 1.35, torso: 1.4, arms: 1, bulk: 1.45, hips: 1.4, hunch: 0.45 },
      head: {
        shape: 'long',
        skin: '#3e3a38',
        nose: 'snout',
        brow: 1,
        eyes: 'glow',
        eyeColor: '#ff6a2a',
        ears: 'pointed',
        hair: 'mohawk',
        hairColor: '#221f1e',
      },
      garb: [
        { piece: 'mantle', color: '#3e3a38' },
        { piece: 'spikedPauldrons', color: '#221f1e' },
      ],
    },
  },
  stats: {
    maxHp: 1450, // health
    armor: 40, // reduces physical damage (basic attacks, bleed)
    magicResist: 22, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 95, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'dire_boar_tusks',
      name: 'Dire Tusks',
      description: 'A wild beast: it only fights with what it was born with.',
      headline: 'Sharp tusks',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
    passive: {
      id: 'dire_charge',
      name: 'Dire Charge',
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
