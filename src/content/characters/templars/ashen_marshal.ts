import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ashen_marshal',
  name: 'The Ashen Marshal',
  faction: 'templars',
  styles: ['tank'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 40,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Sword', 'Knight_Cape'],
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
    hue: null,
    accentHue: 61,
    tone: 0.82,
    gild: true,
    color: '#d8c98f',
    height: 1.86,
    projectile: null,
    feel: {
      weight: 1.6,
      impact: '#ffe08a',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.44, legs: 2.2, torso: 1.35, arms: 1.2, bulk: 1.4, hips: 1.2, hunch: 0.05 },
      parts: { torso: 'Knight', arms: 'Barbarian', legs: 'Knight' },
      head: {
        shape: 'skull',
        skin: '#a89c94',
        eyes: 'hollow',
        eyeColor: '#ff6a2a',
        mask: 'iron',
        maskColor: '#3a3634',
        headwear: 'crown',
        headwearColor: '#6a6460',
      },
      garb: [
        { piece: 'spikedPauldrons', color: '#3a3634' },
        { piece: 'tabard', color: '#3a3230' },
        { piece: 'chains', color: '#4a4644' },
        { piece: 'greaves', color: '#3a3634' },
        { piece: 'mantle', color: '#2a2420' },
      ],
    },
  },
  stats: {
    maxHp: 6600, // health
    armor: 40, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 184.8, // degrees per second
    attackDamage: 85, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 100, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'cinderfall',
      name: 'Cinderfall',
      description:
        '[burn:{0.0} damage] to enemies within {0.target.radius} cells of its target; [stun:stun {0.1}s].',
      headline: 'Rain of fire',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
            radius: 2,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                flat: 260,
                ap: true,
              },
            },
            {
              type: 'stun',
              durationSec: 1,
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 4,
  rarity: 'legendary',
});
