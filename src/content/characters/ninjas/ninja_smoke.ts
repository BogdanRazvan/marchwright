import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ninja_smoke',
  name: 'Smoke Ninja',
  faction: 'ninjas',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Axe'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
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
    hue: 21,
    accentHue: 64,
    tone: 1,
    gild: false,
    color: '#a8323a',
    height: 1,
    projectile: null,
    feel: {
      weight: 0.75,
      impact: '#c89bff',
      debris: 'shadow',
    },
  },
  stats: {
    maxHp: 560, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 58, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
    dodgeChance: 0.15,
  },
  abilities: {
    cast: {
      id: 'smoke_bomb',
      name: 'Smoke Bomb',
      description: 'Drops a smoke bomb: unseen for {0.0}s, it cuts adjacent enemies for {1.0} damage.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'stealth',
              durationSec: [2.5, 2.8, 3.1, 3.8],
            },
          ],
        },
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
                flat: [130, 221, 410, 761],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['silent_smoke_ninja', 'veiled_smoke_ninja'],
  stars: 1,
  rarity: 'common',
});
