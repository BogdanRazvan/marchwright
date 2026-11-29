import { defineCharacter } from '../define';

/** Eastern Empire (spec 0013). */
export default defineCharacter({
  id: 'genin',
  name: 'Genin',
  faction: 'empire',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Sword'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: '1H_Melee_Attack_Slice_Diagonal',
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
    hue: 232,
    accentHue: null,
    tone: 0.45,
    gild: false,
    color: '#c0392b',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 0.8,
      impact: '#ff8a8a',
      debris: 'shadow',
    },
    /** Paper puppet (spec 0020): cut-out pieces on the skeleton. */
    puppet: {
      pal: {
        metal: '#b8c0c8',
        metal2: '#5d636a',
        cloth: '#232838',
        cloth2: '#151822',
        leather: '#3a2418',
        accent: '#a82a22',
        gold: '#c9a23a',
        skin: '#c99a76',
        hair: '#141010',
        dark: '#0c0c10',
        glow: '#ffd27a',
        wood: '#4a3020',
        bone: '#e6dcc4',
      },
      pieces: [
        { role: 'accent', pts: '70,120 40,128 16,172 48,150 80,132', bone: 'chest' },
        { role: 'cloth2', pts: '82,148 94,146 88,206 76,204', bone: 'upperarm.l' },
        { role: 'cloth2', pts: '78,230 98,228 86,300 112,338 86,344 66,300', bone: 'upperleg.l' },
        { role: 'cloth', pts: '100,228 122,232 142,290 152,342 126,344 122,296', bone: 'upperleg.r' },
        { role: 'leather', pts: '84,336 114,334 116,350 80,350', bone: 'foot.l' },
        { role: 'leather', pts: '124,338 154,336 158,350 122,350', bone: 'foot.r' },
        { role: 'cloth', pts: '80,138 124,134 126,234 78,236', bone: 'spine' },
        { role: 'accent', pts: '78,208 126,204 126,216 78,220', bone: 'hips' },
        { role: 'cloth', pts: '82,80 122,76 132,108 120,140 84,142 76,108', bone: 'head' },
        { role: 'skin', pts: '94,96 124,94 124,106 94,108', bone: 'head' },
        { role: 'dark', pts: '108,98 118,98 118,103 108,103', bone: 'head' },
        { role: 'cloth2', pts: '88,110 126,106 128,128 90,132', bone: 'head' },
        { role: 'metal', pts: '156,182 194,116 199,119 162,188', bone: 'hand.r' },
        { role: 'leather', pts: '148,184 160,192 156,200 144,192', bone: 'hand.r' },
        { role: 'cloth', pts: '118,146 132,144 160,176 150,186', bone: 'upperarm.r' },
        { role: 'metal2', pts: '146,170 162,174 156,188 142,184', bone: 'lowerarm.r' },
      ],
    },
    figure: {
      build: { head: 0.46, legs: 2.3, torso: 1.3, arms: 1.1, bulk: 0.8, hips: 0.8, hunch: 0.2 },
      head: {
        shape: 'long',
        skin: '#b48c64',
        eyes: 'slits',
        mask: 'cloth',
        maskColor: '#1e2236',
        headwear: 'hood',
        headwearColor: '#1e2236',
      },
      garb: [
        { piece: 'scarf', color: '#3a1414' },
        { piece: 'bracers', color: '#2a2a2e' },
      ],
    },
  },
  stats: {
    maxHp: 680, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 768, // degrees per second
    attackDamage: 58, // per basic attack
    attackSpeed: 0.85, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'vanish',
      name: 'Vanish',
      description: "Turns invisible for {0.0}s, dashes to the nearest enemy that isn't melee and strikes it.",
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'stealth',
              durationSec: 2,
            },
          ],
        },
        {
          target: {
            kind: 'nearest',
            team: 'enemies',
            ranged: true,
          },
          effects: [
            {
              type: 'dash',
            },
          ],
        },
        {
          target: {
            kind: 'previous',
          },
          effects: [
            {
              type: 'extraAttack',
            },
          ],
        },
      ],
    },
    passive: {
      id: 'first_strike',
      name: 'First Strike',
      role: 'Opens every duel with a heavy blow.',
      description: 'His first attack on each enemy deals {0.0.0} extra.',
      triggers: [
        {
          trigger: 'onAttackHit',
          perUnitLimit: 1,
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 80,
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['chunin'],
  stars: 1,
  rarity: 'common',
});
