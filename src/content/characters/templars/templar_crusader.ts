import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'templar_crusader',
  name: 'Crusader',
  faction: 'templars',
  role: 'fighter',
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
    color: '#d8c98f',
    height: 1.04,
    projectile: null,
    feel: {
      weight: 1.15,
      impact: '#ffe08a',
      debris: 'holy',
    },
  },
  stats: {
    maxHp: 683, // health
    armor: 35, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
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
      id: 'judgement',
      name: 'Judgement',
      description: 'Smites its target for {0.0} damage and stuns it for {0.1}s.',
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
                flat: [220, 374, 693, 1287],
                ap: true,
              },
            },
            {
              type: 'stun',
              durationSec: [1.3, 1.4, 1.6, 1.9],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['sworn_crusader', 'oathbound_crusader'],
  stars: 1,
  rarity: 'rare',
});
