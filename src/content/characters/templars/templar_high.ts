import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'templar_high',
  name: 'High Templar',
  faction: 'templars',
  role: 'tank',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Sword', 'Badge_Shield'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    height: 1.08,
    projectile: null,
    feel: {
      weight: 1.4,
      impact: '#ffe08a',
      debris: 'holy',
    },
  },
  stats: {
    maxHp: 1066, // health
    armor: 35, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 65, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'consecrate',
      name: 'Consecrate',
      description:
        'Shields itself and allies within {0.target.radius} cells for {0.0}, then sears adjacent enemies for {1.0} true damage.',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 2,
            team: 'allies',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                flat: [170, 289, 536, 994],
                ap: true,
              },
              durationSec: 4,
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
              damageType: 'true',
              amount: {
                flat: [140, 238, 441, 819],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['sworn_high_templar', 'oathbound_high_templar'],
  stars: 1,
  rarity: 'unique',
});
