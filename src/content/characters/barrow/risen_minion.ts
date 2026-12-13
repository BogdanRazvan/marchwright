import { defineCharacter } from '../define';

/** The Barrow Host (spec 0050): a small skeleton a Gravedigger raises from the dead. */
export default defineCharacter({
  id: 'risen_minion',
  name: 'Risen Minion',
  faction: 'barrow',
  styles: ['dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: [],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Diagonal',
      attack3: '1H_Melee_Attack_Stab',
      cast: '1H_Melee_Attack_Jump_Chop',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_C_Skeletons',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 95,
    accentHue: 140,
    tone: 0.6,
    gild: false,
    color: '#cfd6bf',
    height: 0.8,
    projectile: null,
    feel: { weight: 0.9, impact: '#d8e2c4', debris: 'holy' },
    figure: {
      build: { head: 0.6, legs: 1.7, torso: 1.0, arms: 0.95, bulk: 0.8, hips: 0.9, hunch: 0.25 },
      head: 'own',
      garb: [{ piece: 'loincloth', color: '#5a5040' }],
    },
  },
  stats: {
    maxHp: 360, // health
    armor: 5, // reduces physical damage (basic attacks, bleed)
    magicResist: 5, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 40, // per basic attack
    attackSpeed: 0.9, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'risen_minion_idle',
      name: 'Restless',
      description: 'No active ability.',
      headline: 'No active',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
    passive: {
      id: 'minion',
      name: 'Minion',
      role: 'Dug up to fight.',
      description: 'Crumbles: loses [dmg:{stats.flat.decayPct}% of max health] a second; never rises again.',
      stats: { flat: { decayPct: 7 } },
      headline: 'Never rises again',
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
