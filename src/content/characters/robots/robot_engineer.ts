import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'robot_engineer',
  name: 'Engineer Bot',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    projectile: 'orb',
    feel: {
      weight: 0.8,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.52, legs: 1.85, torso: 1.15, arms: 1.2, bulk: 0.9, hips: 0.95, hunch: 0.2 },
      parts: { torso: 'Mage', arms: 'Skeleton_Mage', legs: 'Skeleton_Mage' },
      head: { shape: 'dome', skin: '#8a5034', ears: 'big', eyes: 'lens', eyeColor: '#7aff9a' },
      garb: [
        { piece: 'apron', color: '#3a2a1a' },
        { piece: 'satchel', color: '#4a3020' },
      ],
    },
  },
  stats: {
    maxHp: 549, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 39, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 45, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'build_turret',
      name: 'Build Turret',
      description: 'Builds {0.0} Sentry Turret(s) beside itself that shoot on their own.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'summon',
              unit: 'sentry_turret',
              count: [1, 1, 1, 2],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['engineer_bot_mk_ii', 'reinforced_engineer_bot'],
  stars: 1,
  rarity: 'rare',
});
