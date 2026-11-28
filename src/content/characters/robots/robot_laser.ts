import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'robot_laser',
  name: 'Laser Platform',
  faction: 'robots',
  role: 'marksman',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Crossbow', 'Knife_Offhand'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: '2H_Ranged_Shoot',
      cast: '1H_Ranged_Shooting',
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
    height: 1.08,
    projectile: 'bolt',
    feel: {
      weight: 0.8,
      impact: '#8eeaff',
      debris: 'tech',
    },
  },
  stats: {
    maxHp: 636, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 80, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
    armorPen: 0.3,
  },
  abilities: {
    cast: {
      id: 'overcharge_beam',
      name: 'Overcharge Beam',
      description: 'Fires an overcharged beam at its target for {0.0} true damage.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'true',
              amount: {
                flat: [320, 544, 1008, 1872],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['laser_platform_mk_ii', 'reinforced_laser_platform'],
  stars: 1,
  rarity: 'unique',
});
