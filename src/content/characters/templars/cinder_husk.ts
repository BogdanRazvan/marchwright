import { defineCharacter } from '../define';

/** A Cinder Husk (spec 0153): one of the Ashen Marshal's burnt dead. It counts for no faction. */
export default defineCharacter({
  id: 'cinder_husk',
  name: 'Cinder Husk',
  faction: 'templars',
  unaligned: true,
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
    hue: 18,
    accentHue: 24,
    tone: 0.6,
    gild: false,
    color: '#6a5a52',
    height: 0.98,
    projectile: null,
    feel: { weight: 0.9, impact: '#ff9a4a', debris: 'ember' },
    figure: {
      build: { head: 0.52, legs: 1.95, torso: 1.15, arms: 1.15, bulk: 0.9, hips: 0.95, hunch: 0.3 },
      head: 'own',
      garb: [
        { piece: 'tabard', color: '#3a2a24' },
        { piece: 'chains', color: '#4a4644' },
      ],
    },
  },
  stats: {
    maxHp: 700, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 2, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 45, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'cinder_husk_idle',
      name: 'Smouldering',
      description: 'No active ability.',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
