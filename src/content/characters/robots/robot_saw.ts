import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'robot_saw',
  name: 'Buzzsaw',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['2H_Sword'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Slice',
      attack2: '2H_Melee_Attack_Stab',
      attack3: '2H_Melee_Attack_Chop',
      cast: '2H_Melee_Attack_Spin',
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
    hue: null,
    accentHue: null,
    tone: 1,
    gild: false,
    color: '#4f9a9c',
    height: 1.04,
    projectile: null,
    feel: {
      weight: 1.15,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.46, legs: 2, torso: 1.2, arms: 1.25, bulk: 1.05, hips: 0.9, hunch: 0.3 },
      parts: { torso: 'Rogue', arms: 'Skeleton_Warrior', legs: 'Skeleton_Rogue' },
      head: {
        shape: 'bot',
        skin: '#7a4a30',
        eyes: 'glow',
        eyeColor: '#ff3a1a',
        mask: 'grille',
        maskColor: '#2e2e32',
      },
      garb: [
        { piece: 'pipes', color: '#7a4a30' },
        { piece: 'bracers', color: '#7a4a30' },
      ],
    },
  },
  stats: {
    maxHp: 683, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 71, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'saw_spin',
      name: 'Saw Spin',
      description:
        'Spins its blades through adjacent enemies for {0.0} damage. They bleed {0.1} per cell they move.',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                flat: [150, 289, 536, 994],
                ap: true,
              },
            },
            {
              type: 'dot',
              id: 'bleed',
              dps: {
                flat: [30, 51, 95, 176],
                ap: true,
              },
              durationSec: 4,
              damageType: 'physical',
              onMove: true,
            },
          ],
        },
      ],
    },
  },
  upgrade: ['buzzsaw_mk_ii', 'reinforced_buzzsaw'],
  stars: 1,
  rarity: 'rare',
});
