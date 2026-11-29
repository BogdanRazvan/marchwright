import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'mage_archmage',
  name: 'Archmage',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Wand', 'Spellbook'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    hue: 222,
    accentHue: 312,
    tone: 1.15,
    gild: false,
    color: '#8a5cc4',
    height: 1.08,
    projectile: 'orb',
    feel: {
      weight: 0.8,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    /** Paper puppet (spec 0020): cut-out pieces on the skeleton. */
    puppet: {
      pal: {
        metal: '#9aa0a8',
        metal2: '#5d636a',
        cloth: '#3a2a5a',
        cloth2: '#24183c',
        leather: '#4a2a1a',
        accent: '#8a5cc4',
        gold: '#c9a23a',
        skin: '#d4b08e',
        hair: '#e8e2d4',
        dark: '#0f0c14',
        glow: '#c7a6ff',
        wood: '#5a3a22',
        bone: '#e6dcc4',
      },
      pieces: [
        { role: 'cloth2', pts: '64,118 80,118 70,212 54,206', bone: 'upperarm.l' },
        { role: 'wood', pts: '145,40 151,40 154,350 148,350', bone: 'hand.r' },
        { role: 'cloth', pts: '70,110 130,110 152,350 48,350', bone: 'spine' },
        { role: 'cloth2', pts: '48,334 152,334 152,350 48,350', bone: 'spine' },
        { role: 'gold', pts: '72,198 128,194 128,203 72,207', bone: 'hips' },
        { role: 'leather', pts: '62,200 86,200 86,230 62,230', bone: 'hips' },
        { role: 'gold', pts: '72,210 76,210 76,220 72,220', bone: 'hips' },
        { role: 'cloth2', pts: '70,40 118,28 142,80 134,120 66,120 60,80', bone: 'head' },
        { role: 'skin', pts: '84,58 120,58 124,102 88,106', bone: 'head' },
        { role: 'dark', pts: '84,58 120,58 122,74 86,72', bone: 'head' },
        { role: 'glow', pts: '100,75 105,75 105,79 100,79', bone: 'head', glow: true },
        { role: 'glow', pts: '111,75 116,75 116,79 111,79', bone: 'head', glow: true },
        { role: 'skin', pts: '118,78 131,92 118,94', bone: 'head' },
        { role: 'hair', pts: '86,96 124,96 118,190 105,216 92,190', bone: 'head' },
        { role: 'cloth', pts: '122,118 140,124 152,192 134,196', bone: 'upperarm.r' },
        { role: 'skin', pts: '139,184 154,184 154,198 139,198', bone: 'hand.r' },
        { role: 'metal2', pts: '136,28 160,28 164,52 132,52', bone: 'hand.r' },
        { role: 'glow', pts: '140,32 156,32 156,46 140,46', bone: 'hand.r', glow: true },
      ],
    },
    figure: {
      build: { head: 0.52, legs: 1.9, torso: 1.2, arms: 1, bulk: 0.85, hips: 0.9, hunch: 0.25 },
      parts: { torso: 'Mage', arms: 'Mage' },
      head: {
        shape: 'gaunt',
        skin: '#d8c0a8',
        nose: 'hook',
        brow: 0.9,
        eyes: 'dots',
        hair: 'long',
        hairColor: '#d8d0c4',
        beard: 'long',
        headwear: 'pointed',
        headwearColor: '#1a1c2e',
      },
      garb: [
        { piece: 'robe', color: '#1a1c2e' },
        { piece: 'belt', color: '#2a1e14' },
      ],
    },
  },
  stats: {
    maxHp: 666, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 47, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
    magicPen: 0.4,
  },
  abilities: {
    cast: {
      id: 'arcane_storm',
      name: 'Arcane Storm',
      description: 'Calls down arcane fire on {0.target.count} random enemies for {0.0} true damage each.',
      steps: [
        {
          target: {
            kind: 'random',
            team: 'enemies',
            count: [3, 3, 4, 5],
          },
          effects: [
            {
              type: 'damage',
              damageType: 'true',
              amount: {
                flat: [170, 255, 465, 790],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['adept_archmage', 'warded_archmage'],
  stars: 1,
  rarity: 'unique',
});
