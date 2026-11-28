import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'templar_squire',
  name: 'Squire',
  faction: 'templars',
  role: 'tank',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Rectangle_Shield'],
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
    height: 1,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#ffe08a',
      debris: 'holy',
    },
  },
  stats: {
    maxHp: 720, // health
    armor: 35, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 44, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'oath_shield',
      name: 'Oath Shield',
      description: 'Shields itself for {0.0} and taunts adjacent enemies for {1.0}s.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                flat: [240, 408, 756, 1404],
                ap: true,
              },
              durationSec: 5,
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
              type: 'taunt',
              durationSec: [2.5, 2.8, 3.1, 3.8],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['sworn_squire', 'oathbound_squire'],
  stars: 1,
  rarity: 'common',
});
