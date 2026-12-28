import { defineCharacter } from '../define';

/** The Djinn Binder's third star (spec 0114): two djinn at his call. */
export default defineCharacter({
  id: 'master_of_djinn',
  name: 'Master of Djinn',
  faction: 'sultanate',
  class: 'herald',
  styles: ['summoner', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    // Indigo and gold robes, a jewelled turban, a cape and two gold lamps.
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
    hue: 234,
    accentHue: 184,
    tone: 0.6,
    gild: true,
    color: '#2fb2b0',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.7, impact: '#8ee6e0', debris: 'arcane' },
    figure: {
      build: { head: 0.52, legs: 2.05, torso: 1.18, arms: 1.02, bulk: 0.95, hips: 0.98, hunch: 0.1 },
      head: {
        shape: 'broad',
        skin: '#b07c52',
        nose: 'hook',
        eyes: 'glow',
        eyeColor: '#8ee6e0',
        hair: 'bald',
        beard: 'braided',
        headwear: 'turban',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'robe', color: '#2a3460' },
        { piece: 'lantern', color: '#e0b050' },
        { piece: 'sash', color: '#e0b050' },
        { piece: 'mantle', color: '#2fb2b0' },
      ],
    },
  },
  stats: {
    maxHp: 1460, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 32, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 79, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 45, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'bind_djinn_master_of_djinn',
      name: 'Bind',
      description:
        'Binds a djinn (max {0.0.max} summons at once). At the max, [heal:heals them to full]. When one dies, he hides in its lamp for [time:2s], safe from harm, and gains [buff:30 mana].',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'summon',
              unit: 'grand_djinn',
              count: 1,
              max: 2,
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
        'Casts grant wishes in turn: [buff:{0.0.0.buff.stats.pct.attackSpeed}% faster djinn], [shield:djinn shields of {1.0.0.amount.pct.value}% health], or [magic:{2.0.0}]. Each gives his djinn [buff:{0.0.1.buff.stats.pct.attackDamage}% damage and {0.0.1.buff.stats.pct.maxHp}% health].',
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
                { type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 30 } }, durationSec: 6 },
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
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                { type: 'untouchable', durationSec: 2 },
                { type: 'gainMana', amount: { flat: 30 } },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'unique',
});
