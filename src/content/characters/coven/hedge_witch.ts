import { defineCharacter } from '../define';

/** The Coven's common witch (spec 0115): a curse that withers, aimed at the most hexed enemy. */
export default defineCharacter({
  id: 'hedge_witch',
  name: 'Hedge Witch',
  faction: 'coven',
  class: 'mystic',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  attackDamageType: 'magic',
  looks: {
    // A young hedge witch: a violet hood, a bone charm, a crooked staff.
    body: 'Mage',
    props: ['2H_Staff'],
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
    gild: false,
    color: '#9a6ad0',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.6, impact: '#c8a4ee', debris: 'shadow' },
    figure: {
      build: { head: 0.52, legs: 2.0, torso: 1.1, arms: 1.0, bulk: 0.82, hips: 0.95, hunch: 0.05 },
      head: {
        shape: 'long',
        skin: '#e8c4a0',
        nose: 'small',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#5e3e26',
        headwear: 'hood',
        headwearColor: '#6a3aa0',
      },
      garb: [
        { piece: 'robe', color: '#44206e' },
        { piece: 'beads', color: '#cfc2a0' },
        { piece: 'sash', color: '#6a3aa0' },
      ],
    },
  },
  stats: {
    maxHp: 528, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 39, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'wither',
      name: 'Wither',
      description:
        'The most hexed enemy in reach takes [magic:{0.0}] and deals [weak:{-0.1.buff.stats.pct.attackDamage}% less] with attacks for [time:{0.1.buff.durationSec}s]. Then every hexed enemy takes [magic:{1.0.amount.pct.value}%].',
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
      role: 'Hunts the enemy the Coven has cursed the most.',
      description:
        'Wither picks the enemy in reach with the most [hex:hex stacks]. If none is hexed, it picks her target.',
    },
  },
  upgrade: ['cunning_woman'],
  stars: 1,
  rarity: 'common',
});
