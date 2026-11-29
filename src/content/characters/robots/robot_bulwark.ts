import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'robot_bulwark',
  name: 'Bulwark Bot',
  faction: 'robots',
  styles: ['tank'],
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
    color: '#4f9a9c',
    height: 1,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.46, legs: 1.75, torso: 1.25, arms: 1.1, bulk: 1.35, hips: 1.2, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Skeleton_Warrior', legs: 'Knight' },
      head: { shape: 'bot', skin: '#5a5c60', jaw: 'heavy', eyes: 'visor', eyeColor: '#7ad8ff' },
      garb: [
        { piece: 'plating', color: '#5a5c60' },
        { piece: 'pauldrons', color: '#5a5c60' },
      ],
    },
  },
  stats: {
    maxHp: 720, // health
    armor: 50, // reduces physical damage (basic attacks, bleed)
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
      id: 'fortify',
      name: 'Fortify',
      description: 'Locks its plating: shields itself for {0.0} and taunts adjacent enemies for {1.0}s.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                flat: [202, 344, 638, 1185],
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
              durationSec: [2, 2.2, 2.5, 3],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['bulwark_bot_mk_ii', 'reinforced_bulwark_bot'],
  stars: 1,
  rarity: 'common',
});
