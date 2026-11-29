import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'sentry_turret',
  name: 'Sentry Turret',
  faction: 'robots',
  styles: ['dps'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['2H_Crossbow'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Ranged_Shoot',
      attack2: '1H_Ranged_Shoot',
      attack3: '2H_Ranged_Shooting',
      cast: '2H_Ranged_Shooting',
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
    height: 0.72,
    projectile: 'bolt',
    feel: {
      weight: 0.8,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.5, legs: 1.4, torso: 1, arms: 0.9, bulk: 1.2, hips: 1.3, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Skeleton_Minion', legs: 'Skeleton_Minion' },
      head: {
        shape: 'lamp',
        skin: '#5a5c60',
        ears: 'big',
        nose: 'snout',
        eyes: 'lens',
        eyeColor: '#ff3a1a',
        headwear: 'antenna',
        headwearColor: '#5a5c60',
      },
      garb: [
        { piece: 'plating', color: '#5a5c60' },
        { piece: 'skirt', color: '#5a5c60' },
      ],
    },
  },
  stats: {
    maxHp: 160, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 0, // cells per second
    turnSpeed: 288, // degrees per second
    attackDamage: 10, // per basic attack
    attackSpeed: 0.9, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'sentry_idle',
      name: 'Sentry',
      description: 'Shoots the nearest enemy in range on its own.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'gainMana',
              amount: {
                flat: 0,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
