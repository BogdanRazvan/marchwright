import { defineCharacter } from '../define';

/** The Sultanate's summoner (spec 0114): a bound djinn, and a wish with every spell. */
export default defineCharacter({
  id: 'djinn_binder',
  name: 'Djinn Binder',
  faction: 'sultanate',
  class: 'mystic',
  styles: ['summoner', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    // An indigo robe, a turquoise turban, an oil lamp at the belt, a wand.
    body: 'Mage',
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
    hue: 230,
    accentHue: 180,
    tone: 0.6,
    gild: false,
    color: '#2fb2b0',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.7, impact: '#8ee6e0', debris: 'arcane' },
    figure: {
      build: { head: 0.52, legs: 1.95, torso: 1.15, arms: 1.0, bulk: 0.9, hips: 0.95, hunch: 0.15 },
      head: {
        shape: 'broad',
        skin: '#b07c52',
        nose: 'hook',
        eyes: 'dots',
        hair: 'bald',
        beard: 'goatee',
        headwear: 'turban',
        headwearColor: '#2fb2b0',
      },
      garb: [
        { piece: 'robe', color: '#2a3460' },
        { piece: 'lantern', color: '#e0b050' },
        { piece: 'sash', color: '#2fb2b0' },
      ],
    },
  },
  stats: {
    maxHp: 470, // health
    armor: 12, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 30, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 40, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'bind_djinn',
      name: 'Bind',
      description:
        'Binds a djinn to fight for him. With the djinn standing, he [heal:heals] it to full instead.',
      headline: 'Calls a djinn',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'summon',
              unit: 'djinn',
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
        'Each cast grants a wish, in turn: his djinn [buff:attacks {0.0.0.buff.stats.pct.attackSpeed}% faster], gets a [shield:shield of {1.0.0}], or hits for [magic:{2.0.0}].',
      headline: 'Wishes in turn',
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
              effects: [{ type: 'gainMana', amount: { flat: 0 } }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['lamp_keeper'],
  stars: 1,
  rarity: 'unique',
});
