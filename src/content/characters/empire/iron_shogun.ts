import { defineCharacter } from '../define';

/** Act 2's boss (spec 0014): a lord in iron with a great blade. */
export default defineCharacter({
  id: 'iron_shogun',
  name: 'The Iron Shogun',
  faction: 'empire',
  styles: ['tank', 'dps'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 60,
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
    hue: 356,
    accentHue: 45,
    tone: 0.7,
    gild: true,
    color: '#c0392b',
    height: 1.95,
    projectile: null,
    feel: {
      weight: 1.6,
      impact: '#ffd27a',
      debris: 'ember',
    },
    /** Paper puppet (spec 0020): cut-out pieces on the skeleton. */
    puppet: {
      pal: {
        metal: '#b8c0c8',
        metal2: '#2a2a2e',
        cloth: '#8e1e18',
        cloth2: '#5a120e',
        leather: '#2a1a12',
        accent: '#b8231c',
        gold: '#d4a63a',
        skin: '#a82a22',
        hair: '#141010',
        dark: '#0c0a0a',
        glow: '#ff7a2a',
        wood: '#3a2418',
        bone: '#ece4d0',
      },
      pieces: [
        { role: 'metal2', pts: '70,288 96,288 94,340 66,340', bone: 'upperleg.l' },
        { role: 'metal2', pts: '104,288 130,288 134,340 106,340', bone: 'upperleg.r' },
        { role: 'leather', pts: '62,334 98,334 100,350 58,350', bone: 'foot.l' },
        { role: 'leather', pts: '104,334 138,334 142,350 102,350', bone: 'foot.r' },
        { role: 'cloth', pts: '58,228 142,228 152,292 48,292', bone: 'hips' },
        { role: 'cloth2', pts: '56,248 146,248 146,254 56,254', bone: 'hips' },
        { role: 'cloth2', pts: '52,270 148,270 150,276 52,276', bone: 'hips' },
        { role: 'cloth', pts: '62,110 138,110 134,240 66,240', bone: 'spine' },
        { role: 'cloth2', pts: '64,140 136,140 136,146 64,146', bone: 'spine' },
        { role: 'cloth2', pts: '64,170 136,170 136,176 64,176', bone: 'spine' },
        { role: 'cloth2', pts: '66,200 134,200 134,206 66,206', bone: 'spine' },
        { role: 'metal2', pts: '42,100 82,94 86,142 46,148', bone: 'upperarm.l' },
        { role: 'metal2', pts: '118,94 158,100 154,148 114,142', bone: 'upperarm.r' },
        { role: 'bone', pts: '44,100 36,84 52,96', bone: 'upperarm.l' },
        { role: 'bone', pts: '156,100 164,84 148,96', bone: 'upperarm.r' },
        { role: 'metal', pts: '140,172 196,28 201,32 146,178', bone: 'hand.r' },
        { role: 'gold', pts: '134,170 150,176 146,184 130,178', bone: 'hand.r' },
        { role: 'cloth', pts: '128,128 150,128 150,190 132,190', bone: 'upperarm.r' },
        { role: 'metal2', pts: '56,70 144,70 152,98 48,98', bone: 'head' },
        { role: 'metal2', pts: '72,42 128,42 136,74 64,74', bone: 'head' },
        { role: 'gold', pts: '80,12 100,34 120,12 117,28 100,46 83,28', bone: 'head' },
        { role: 'skin', pts: '80,72 120,72 122,112 78,112', bone: 'head' },
        { role: 'glow', pts: '86,82 96,82 96,88 86,88', bone: 'head', glow: true },
        { role: 'glow', pts: '104,82 114,82 114,88 104,88', bone: 'head', glow: true },
        { role: 'bone', pts: '86,100 114,100 114,106 86,106', bone: 'head' },
        { role: 'bone', pts: '78,74 72,60 84,70', bone: 'head' },
        { role: 'bone', pts: '122,74 128,60 116,70', bone: 'head' },
      ],
    },
    figure: {
      build: { head: 0.44, legs: 2.2, torso: 1.4, arms: 1.25, bulk: 1.45, hips: 1.3, hunch: 0.05 },
      parts: { torso: 'Knight', arms: 'Barbarian', legs: 'Knight' },
      head: {
        shape: 'broad',
        skin: '#8f8a84',
        eyes: 'glow',
        eyeColor: '#ff3a1a',
        mask: 'oni',
        maskColor: '#3a0a08',
        headwear: 'kabuto',
        headwearColor: '#1a1a1c',
      },
      garb: [
        { piece: 'spikedPauldrons', color: '#1a1a1c' },
        { piece: 'tassets', color: '#2a0a08' },
        { piece: 'greaves', color: '#1a1a1c' },
        { piece: 'banner', color: '#6a1a16' },
        { piece: 'chains', color: '#3a3a3e' },
      ],
    },
  },
  stats: {
    maxHp: 9000, // health
    armor: 60, // reduces physical damage (basic attacks, bleed)
    magicResist: 40, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 240, // degrees per second
    attackDamage: 130, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 100, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'shogun_sweep',
      name: "Shogun's Sweep",
      description:
        'Sweeps the great blade around him: enemies within {0.target.radius} cell take {0.0} damage and are taunted for {0.1}s.',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 320, ap: true } },
            { type: 'taunt', durationSec: 3 },
          ],
        },
      ],
    },
    passive: {
      id: 'iron_will',
      name: 'Iron Will',
      role: 'Turns aside the first blow from each foe and grows deadlier as he bleeds.',
      description:
        'The first attack from each enemy is blocked. His attacks deal up to {stats.flat.damageWhenHurt}% more as he loses health.',
      stats: { flat: { blockFirstAttacks: 1, damageWhenHurt: 60 } },
    },
  },
  upgrade: [],
  stars: 4,
  rarity: 'legendary',
});
