import { defineCharacter } from '../define';

/** The Barrow Host (spec 0050): a skeleton archer risen from a fallen ranged ally or a marked enemy. */
export default defineCharacter({
  id: 'risen_archer',
  name: 'Risen Archer',
  faction: 'barrow',
  styles: ['dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Skeleton_Rogue',
    props: ['Bow'],
    clips: {
      idle: 'Idle_B',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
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
    height: 0.95,
    projectile: 'bolt',
    feel: { weight: 0.9, impact: '#d8e2c4', debris: 'holy' },
    figure: {
      build: { head: 0.55, legs: 1.95, torso: 1.1, arms: 1.0, bulk: 0.85, hips: 1, hunch: 0.15 },
      head: 'own',
      garb: [
        { piece: 'quiver', color: '#4a4438' },
        { piece: 'belt', color: '#4a4438' },
      ],
    },
  },
  stats: {
    maxHp: 520, // health
    armor: 5, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 60, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'risen_archer_idle',
      name: 'Restless',
      description: 'No active ability.',
      headline: 'No active',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
    passive: {
      id: 'risen_archer_note',
      name: 'Risen',
      role: 'Bones with a bow.',
      description: 'Crumbles: loses [dmg:{stats.flat.decayPct}% of max health] a second; never rises again.',
      stats: { flat: { decayPct: 5 } },
      headline: 'Never rises again',
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
