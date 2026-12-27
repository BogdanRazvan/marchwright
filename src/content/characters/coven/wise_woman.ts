import { defineCharacter } from '../define';

/** The Hedge Witch at 3 stars (spec 0115): each burst of an enemy she hexed gives her mana. */
export default defineCharacter({
  id: 'wise_woman',
  name: 'Wise Woman',
  faction: 'coven',
  class: 'mystic',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  attackDamageType: 'magic',
  looks: {
    // An old wise woman: grey hair under a crown of twigs, bone charms down to the knee.
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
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
    hue: 275,
    accentHue: 45,
    tone: 0.7,
    gild: true,
    color: '#9a6ad0',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.6, impact: '#c8a4ee', debris: 'shadow' },
    figure: {
      build: { head: 0.58, legs: 1.8, torso: 1.2, arms: 1.05, bulk: 0.9, hips: 1.05, hunch: 0.22 },
      head: {
        shape: 'gaunt',
        skin: '#d0a888',
        nose: 'hook',
        jaw: 'pointed',
        eyes: 'glow',
        hair: 'long',
        hairColor: '#c8c0b4',
        headwear: 'antlers',
        headwearColor: '#8a7a5e',
      },
      garb: [
        { piece: 'robe', color: '#26103e' },
        { piece: 'beads', color: '#f0e6cc' },
        { piece: 'mantle', color: '#6a3aa0' },
        { piece: 'vials', color: '#9a6ad0' },
      ],
    },
  },
  stats: {
    maxHp: 1920, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 36, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 136, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 25, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'wither_wise_woman',
      name: 'Wither',
      description:
        'The most hexed enemy and one by it take [magic:{0.0}] and hit [weak:{-0.1.buff.stats.pct.attackDamage}% weaker] for [time:{0.1.buff.durationSec}s]; at death this moves to the nearest enemy. All hexed take [magic:{2.0.amount.pct.value}%].',
      steps: [
        {
          target: { kind: 'mostHexed' },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { pct: { of: 'selfAttackDamage', value: 150 } } },
            {
              type: 'buff',
              buff: {
                id: 'withered',
                durationSec: 3,
                stats: { pct: { attackDamage: -25 } },
                stacking: 'refresh',
                passes: true,
              },
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'previous',
            radius: 1,
            team: 'enemies',
            includeCenter: false,
            max: 1,
          },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { pct: { of: 'selfAttackDamage', value: 150 } } },
            {
              type: 'buff',
              buff: {
                id: 'withered',
                durationSec: 3,
                stats: { pct: { attackDamage: -25 } },
                stacking: 'refresh',
                passes: true,
              },
            },
          ],
        },
        {
          target: { kind: 'all', team: 'enemies', has: 'hex' },
          effects: [
            { type: 'damage', damageType: 'magic', amount: { pct: { of: 'selfAttackDamage', value: 40 } } },
          ],
        },
      ],
    },
    passive: {
      id: 'bitter_eye',
      name: 'Bitter Eye',
      role: 'Hunts the most cursed enemy, and every burst she sets up fills her mana.',
      description:
        'Wither picks the enemy in reach with the most [hex:hex stacks]. If none is hexed, it picks her target. When her hex makes an enemy burst, she gains [buff:{triggers.0.steps.0.effects.0} mana].',
      triggers: [
        {
          trigger: 'onHexBurst',
          mineOnly: true,
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 25 } }] }],
        },
      ],
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'common',
  lineEnds: true,
});
