import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ninja_shuriken',
  name: 'Shuriken Adept',
  faction: 'ninjas',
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
    hue: 355,
    accentHue: 50,
    tone: 1,
    gild: false,
    color: '#a8323a',
    height: 1,
    projectile: 'bolt',
    feel: {
      weight: 0.8,
      impact: '#c89bff',
      debris: 'shadow',
    },
  },
  stats: {
    maxHp: 430, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 686.4, // degrees per second
    attackDamage: 54, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'shuriken_fan',
      name: 'Shuriken Fan',
      description:
        'Throws shuriken at {0.target.count} random enemies for {0.0} damage. Each bleeds {0.1} per cell it moves.',
      steps: [
        {
          target: {
            kind: 'random',
            team: 'enemies',
            count: 3,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                flat: [110, 187, 347, 644],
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
  upgrade: ['silent_shuriken_adept', 'veiled_shuriken_adept'],
  stars: 1,
  rarity: 'common',
});
