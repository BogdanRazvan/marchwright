import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'templar_arbalist',
  name: 'Arbalist',
  faction: 'templars',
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
    color: '#d8c98f',
    height: 1,
    projectile: 'bolt',
    feel: {
      weight: 0.8,
      impact: '#ffe08a',
      debris: 'holy',
    },
  },
  stats: {
    maxHp: 430, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 54, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
    armorPen: 0.5,
  },
  abilities: {
    cast: {
      id: 'piercing_bolt',
      name: 'Piercing Bolt',
      description: 'Looses a heavy bolt at its target for {0.0} physical damage.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                flat: [260, 442, 819, 1521],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['sworn_arbalist', 'oathbound_arbalist'],
  stars: 1,
  rarity: 'common',
});
