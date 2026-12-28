import { defineCharacter } from '../define';

/** The Barrow Host (spec 0050): a hunched gravedigger with a spade, raising the dead he buries. */
export default defineCharacter({
  id: 'gravedigger',
  name: 'Gravedigger',
  faction: 'barrow',
  class: 'herald',
  styles: ['summoner', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['Shovel'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Spellcast_Summon',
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
    color: '#a8b890',
    height: 0.9,
    projectile: 'orb',
    feel: { weight: 0.9, impact: '#d8e2c4', debris: 'holy' },
    figure: {
      build: { head: 0.6, legs: 1.75, torso: 1.05, arms: 1.0, bulk: 0.85, hips: 0.95, hunch: 0.35 },
      head: 'own',
      garb: [
        { piece: 'robe', color: '#4a4438' },
        { piece: 'satchel', color: '#3a3428' },
      ],
    },
  },
  stats: {
    maxHp: 543, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 38, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'dig',
      name: 'Dig',
      description:
        'Digs up a skeleton minion to fight for him (max {0.0.max} summon at once). At the max, the old one bursts: [dmg:{0.0.burst.damage} damage] to enemies next to it.',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            { type: 'summon', unit: 'risen_minion', count: 1, max: 1, burst: { damage: 50, radius: 1 } },
          ],
        },
      ],
    },
    passive: {
      id: 'grave_robber',
      name: 'Grave Robber',
      role: 'Every death near him is another body for the Host.',
      description:
        'When a friend or foe (not summoned) dies within {graveRobber.radius} cells, a skeleton minion rises to fight for him (max {graveRobber.maxMinions} summon at once).',
      graveRobber: { unit: 'risen_minion', radius: 2, maxMinions: 1 },
    },
  },
  upgrade: ['bone_collector'],
  stars: 1,
  rarity: 'common',
});
