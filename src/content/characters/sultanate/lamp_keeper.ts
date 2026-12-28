import { defineCharacter } from '../define';

/** The Djinn Binder's second star (spec 0114): every wish makes his djinn grow. */
export default defineCharacter({
  id: 'lamp_keeper',
  name: 'Lamp Keeper',
  faction: 'sultanate',
  class: 'herald',
  styles: ['summoner', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    // A turquoise robe, a sand turban, a cape and a gold lamp.
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook', 'Mage_Cape'],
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
    hue: 232,
    accentHue: 182,
    tone: 0.6,
    gild: false,
    color: '#2fb2b0',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.7, impact: '#8ee6e0', debris: 'arcane' },
    figure: {
      build: { head: 0.52, legs: 2.0, torso: 1.16, arms: 1.0, bulk: 0.92, hips: 0.96, hunch: 0.12 },
      head: {
        shape: 'broad',
        skin: '#b07c52',
        nose: 'hook',
        eyes: 'dots',
        hair: 'bald',
        beard: 'long',
        headwear: 'turban',
        headwearColor: '#e0bd7a',
      },
      garb: [
        { piece: 'robe', color: '#2fb2b0' },
        { piece: 'lantern', color: '#e0b050' },
        { piece: 'sash', color: '#2a3460' },
      ],
    },
  },
  stats: {
    maxHp: 1350, // health
    armor: 16, // reduces physical damage (basic attacks, bleed)
    magicResist: 26, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 82, // per basic attack
    attackSpeed: 0.72, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 40, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'bind_djinn_lamp_keeper',
      name: 'Bind',
      description:
        'Binds a djinn to fight for him (max {0.0.max} summon at once). While it lives, he [heal:heals it to full] instead.',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'summon',
              unit: 'lamp_djinn',
              count: 1,
              max: 1,
              full: [{ type: 'heal', amount: { pct: { of: 'targetMaxHp', value: 100 } } }],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'three_wishes',
      name: 'Three Wishes',
      role: 'Each spell grants the next wish: haste, a shield, a blow.',
      description:
        'Casts grant wishes in turn: [buff:{0.0.0.buff.stats.pct.attackSpeed}% faster djinn], [shield:djinn shield of {1.0.0.amount.pct.value}% health], or [magic:{2.0.0}]. Each gives the djinn [buff:{0.0.1.buff.stats.pct.attackDamage}% damage and {0.0.1.buff.stats.pct.maxHp}% health].',
      triggers: [
        {
          trigger: 'onCast',
          everyN: 3,
          everyNAt: 1,
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 10, team: 'allies', ownSummons: true },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'wish_haste',
                    durationSec: 5,
                    stats: { pct: { attackSpeed: 50 } },
                    stacking: 'refresh',
                  },
                },
                {
                  type: 'buff',
                  buff: { id: 'lamp', stats: { pct: { attackDamage: 12, maxHp: 8 } }, stacking: 'stack' },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onCast',
          everyN: 3,
          everyNAt: 2,
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 10, team: 'allies', ownSummons: true },
              effects: [
                { type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 35 } }, durationSec: 6 },
                {
                  type: 'buff',
                  buff: { id: 'lamp', stats: { pct: { attackDamage: 12, maxHp: 8 } }, stacking: 'stack' },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onCast',
          everyN: 3,
          steps: [
            {
              target: { kind: 'currentTarget' },
              effects: [
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: { pct: { of: 'selfAttackDamage', value: 300 } },
                },
              ],
            },
            {
              target: { kind: 'area', center: 'self', radius: 10, team: 'allies', ownSummons: true },
              effects: [
                {
                  type: 'buff',
                  buff: { id: 'lamp', stats: { pct: { attackDamage: 12, maxHp: 8 } }, stacking: 'stack' },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['master_of_djinn'],
  stars: 2,
  rarity: 'unique',
});
