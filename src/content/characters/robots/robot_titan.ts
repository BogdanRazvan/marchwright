import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'robot_titan',
  name: 'Titan Mech',
  faction: 'robots',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['1H_Sword', 'Round_Shield'],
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
    tone: 0.82,
    gild: false,
    color: '#4f9a9c',
    height: 1.08,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.42, legs: 1.8, torso: 1.35, arms: 1.25, bulk: 1.45, hips: 1.3, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Barbarian', legs: 'Knight' },
      head: { shape: 'bot', skin: '#2e2e32', jaw: 'strong', brow: 1, eyes: 'visor', eyeColor: '#ffb02a' },
      garb: [
        { piece: 'plating', color: '#2e2e32' },
        { piece: 'spikedPauldrons', color: '#2e2e32' },
        { piece: 'pipes', color: '#2e2e32' },
      ],
    },
  },
  stats: {
    maxHp: 1066, // health
    armor: 55, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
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
      id: 'seismic_slam',
      name: 'Seismic Slam',
      description: 'Slams the ground for {0.0} damage to adjacent enemies and stuns them for {0.1}s.',
      steps: [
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
                flat: [180, 306, 567, 1053],
                ap: true,
              },
            },
            {
              type: 'stun',
              durationSec: [1.5, 1.7, 1.9, 2.3],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['titan_mech_mk_ii', 'reinforced_titan_mech'],
  stars: 1,
  rarity: 'unique',
});
