import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ranger_warden',
  name: 'Grove Warden',
  faction: 'rangers',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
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
    hue: 100,
    accentHue: 152,
    tone: 1,
    gild: false,
    color: '#4f8a3c',
    height: 1.04,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    /** Paper puppet (spec 0020): cut-out pieces on the skeleton. */
    puppet: {
      pal: {
        metal: '#8d939a',
        metal2: '#5d636a',
        cloth: '#4a5a32',
        cloth2: '#2e3a20',
        leather: '#4a3020',
        accent: '#6a8a3a',
        gold: '#c9a23a',
        skin: '#b98a64',
        hair: '#8a3a1a',
        dark: '#100e0a',
        glow: '#b6ff7a',
        wood: '#5a3e24',
        bone: '#e2d6b8',
        fur: '#7a6a52',
      },
      pieces: [
        { role: 'hair', pts: '70,50 130,50 138,112 62,112', bone: 'head' },
        { role: 'leather', pts: '40,120 62,120 60,222 38,220', bone: 'upperarm.l' },
        { role: 'leather', pts: '66,232 98,232 96,340 60,340', bone: 'upperleg.l' },
        { role: 'leather', pts: '104,232 136,232 142,340 106,340', bone: 'upperleg.r' },
        { role: 'fur', pts: '56,330 100,330 102,350 52,350', bone: 'foot.l' },
        { role: 'fur', pts: '102,330 146,330 150,350 102,350', bone: 'foot.r' },
        { role: 'cloth', pts: '56,110 144,110 140,242 60,242', bone: 'spine' },
        { role: 'cloth2', pts: '72,150 128,150 126,160 74,160', bone: 'spine' },
        { role: 'cloth2', pts: '70,184 130,184 128,194 72,194', bone: 'spine' },
        { role: 'leather', pts: '60,222 140,222 140,238 60,238', bone: 'hips' },
        { role: 'bone', pts: '92,222 108,222 108,238 92,238', bone: 'hips' },
        {
          role: 'fur',
          pts: '40,96 160,96 164,134 152,124 140,140 126,126 112,142 100,128 86,142 72,126 58,140 46,124 36,134',
          bone: 'chest',
        },
        { role: 'skin', pts: '80,52 120,52 124,100 76,100', bone: 'head' },
        { role: 'dark', pts: '84,66 96,66 96,70 84,70', bone: 'head' },
        { role: 'dark', pts: '104,66 116,66 116,70 104,70', bone: 'head' },
        { role: 'hair', pts: '80,84 120,84 113,140 100,158 87,140', bone: 'head' },
        {
          role: 'bone',
          pts: '84,54 88,54 70,22 60,26 66,10 72,16 78,30 84,22 82,8 90,10 92,34',
          bone: 'head',
        },
        {
          role: 'bone',
          pts: '116,54 112,54 130,22 140,26 134,10 128,16 122,30 116,22 118,8 110,10 108,34',
          bone: 'head',
        },
        { role: 'wood', pts: '148,330 154,332 174,62 168,60', bone: 'hand.r' },
        { role: 'metal', pts: '150,62 196,38 202,104 156,92', bone: 'hand.r' },
        { role: 'leather', pts: '138,120 162,120 170,212 146,216', bone: 'upperarm.r' },
        { role: 'skin', pts: '146,206 168,206 168,222 146,222', bone: 'hand.r' },
      ],
    },
    figure: {
      build: { head: 0.48, legs: 2, torso: 1.3, arms: 1.15, bulk: 1.3, hips: 1.15, hunch: 0 },
      parts: { torso: 'Barbarian', arms: 'Barbarian' },
      head: {
        shape: 'broad',
        skin: '#7e5638',
        nose: 'broad',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'mane',
        hairColor: '#3a2a18',
        beard: 'braided',
      },
      garb: [
        { piece: 'mantle', color: '#6a5a3a' },
        { piece: 'belt', color: '#5a4028' },
      ],
    },
  },
  stats: {
    maxHp: 878, // health
    armor: 35, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 54, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'thorn_wall',
      name: 'Thorn Wall',
      description:
        'Shields itself for {0.0}, then pushes adjacent enemies back {1.0} cell and entangles them for {1.1}s.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                flat: [172, 293, 544, 1010],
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
              type: 'knockback',
              cells: 1,
            },
            {
              type: 'root',
              durationSec: [1.5, 1.7, 1.9, 2.3],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['keen_grove_warden', 'thornbound_grove_warden'],
  stars: 1,
  rarity: 'rare',
});
