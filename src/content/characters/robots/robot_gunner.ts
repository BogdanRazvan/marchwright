import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'robot_gunner',
  name: 'Gun Drone',
  faction: 'robots',
  role: 'marksman',
  pool: 'player',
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
    height: 1,
    projectile: 'bolt',
    feel: {
      weight: 0.8,
      impact: '#8eeaff',
      debris: 'tech',
    },
  },
  stats: {
    maxHp: 430, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 54, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'rapid_fire',
      name: 'Rapid Fire',
      description: 'Spins up its barrels: attacks {0.0.buff.stats.pct.attackSpeed}% faster for {0.0}s.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'rapid_fire',
                durationSec: [4, 4.4, 5, 6],
                stacking: 'refresh',
                stats: {
                  pct: {
                    attackSpeed: 85,
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['gun_drone_mk_ii', 'reinforced_gun_drone'],
  stars: 1,
  rarity: 'common',
});
