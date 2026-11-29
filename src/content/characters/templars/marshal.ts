import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'marshal',
  name: 'Marshal',
  faction: 'templars',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // Heavy plate, shield and mace (an axe stands in until a mace asset is added).
    body: 'Knight',
    props: ['1H_Axe', 'Rectangle_Shield', 'Knight_Cape'],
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
    height: 1.05,
    projectile: null,
    feel: { weight: 1.35, impact: '#ffe08a', debris: 'holy' },
    /** Paper puppet (spec 0020): cut-out pieces on the skeleton. */
    puppet: {
      pal: {
        metal: '#8d939a',
        metal2: '#5d636a',
        cloth: '#d9d0bb',
        cloth2: '#6e1c18',
        leather: '#5a3b24',
        accent: '#b8231c',
        gold: '#c9a23a',
        skin: '#c99a76',
        hair: '#3a2a1a',
        dark: '#141010',
        glow: '#ffd27a',
        wood: '#6a4a2a',
        bone: '#e6dcc4',
      },
      pieces: [
        { role: 'cloth2', pts: '60,96 140,96 152,332 48,332', bone: 'chest' },
        { role: 'metal2', pts: '75,230 98,230 96,338 70,338', bone: 'upperleg.l' },
        { role: 'metal', pts: '102,230 125,230 130,338 104,338', bone: 'upperleg.r' },
        { role: 'leather', pts: '64,332 99,332 101,350 60,350', bone: 'foot.l' },
        { role: 'leather', pts: '102,332 134,332 138,350 102,350', bone: 'foot.r' },
        { role: 'metal', pts: '68,110 132,110 128,236 72,236', bone: 'spine' },
        { role: 'cloth', pts: '80,118 120,118 125,292 75,292', bone: 'spine' },
        { role: 'accent', pts: '95,132 105,132 105,246 95,246', bone: 'spine' },
        { role: 'accent', pts: '82,164 118,164 118,174 82,174', bone: 'spine' },
        { role: 'leather', pts: '72,214 128,214 128,226 72,226', bone: 'hips' },
        { role: 'gold', pts: '94,214 106,214 106,226 94,226', bone: 'hips' },
        { role: 'metal', pts: '52,102 82,96 86,130 56,136', bone: 'upperarm.l' },
        { role: 'metal', pts: '118,96 148,102 144,136 114,130', bone: 'upperarm.r' },
        { role: 'metal', pts: '126,130 144,126 162,178 148,186', bone: 'upperarm.r' },
        { role: 'wood', pts: '148,182 154,184 182,96 176,94', bone: 'hand.r' },
        { role: 'metal2', pts: '166,68 188,68 196,92 178,106 158,92', bone: 'hand.r' },
        { role: 'metal', pts: '38,140 92,140 88,222 65,264 42,222', bone: 'lowerarm.l' },
        { role: 'accent', pts: '61,152 69,152 69,232 61,232', bone: 'lowerarm.l' },
        { role: 'accent', pts: '48,180 82,180 82,188 48,188', bone: 'lowerarm.l' },
        { role: 'metal', pts: '80,94 120,94 127,112 73,112', bone: 'head' },
        { role: 'metal', pts: '78,40 122,40 127,100 73,100', bone: 'head' },
        { role: 'dark', pts: '82,63 120,63 120,70 82,70', bone: 'head' },
        { role: 'dark', pts: '98,70 102,70 102,92 98,92', bone: 'head' },
        { role: 'gold', pts: '80,28 90,34 100,24 110,34 120,28 122,42 78,42', bone: 'head' },
      ],
    },
    figure: {
      build: { head: 0.48, legs: 1.95, torso: 1.25, arms: 1.1, bulk: 1.3, hips: 1.15, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Barbarian', legs: 'Knight' },
      head: {
        shape: 'broad',
        skin: '#c48a6c',
        nose: 'broad',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'shaved',
        hairColor: '#5a5048',
        beard: 'full',
        scar: true,
      },
      garb: [
        { piece: 'mantle', color: '#3a2a22' },
        { piece: 'spikedPauldrons', color: '#7a7e84' },
        { piece: 'tassets', color: '#7a7e84' },
      ],
    },
  },
  stats: {
    maxHp: 1450, // health
    armor: 70, // reduces physical damage (basic attacks, bleed)
    magicResist: 35, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 80, // per basic attack
    attackSpeed: 0.62, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'bulwark',
      name: 'Bulwark',
      description:
        'Raises a shield that blocks {0.0} damage for 6s. When it breaks, it bursts for {0.0.onBreak.0.effects.0} damage to enemies around him.',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'shield',
              amount: { flat: 338, ap: true },
              durationSec: 6,
              onBreak: [
                {
                  target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
                  effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 140, ap: true } }],
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'iron_wall',
      name: 'Shield Wall',
      role: 'Holds the line and shields the allies beside him.',
      description: 'Allies on the four cells beside him gain 25 armor.',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'allies',
                includeCenter: false,
                shape: 'cross',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'marshal_ward',
                    durationSec: 1.5,
                    stacking: 'refresh',
                    stats: { flat: { armor: 25 } },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onInterval',
          intervalSec: 1,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'allies',
                includeCenter: false,
                shape: 'cross',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'marshal_ward',
                    durationSec: 1.5,
                    stacking: 'refresh',
                    stats: { flat: { armor: 25 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['crusader'],
  stars: 2,
  rarity: 'common',
});
