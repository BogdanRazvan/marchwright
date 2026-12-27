import { defineCharacter } from '../define';

/** The Hedge Witch at 2 stars (spec 0115): Wither also strikes one enemy beside the target. */
export default defineCharacter({
  id: 'cunning_woman',
  name: 'Cunning Woman',
  faction: 'coven',
  class: 'mystic',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  attackDamageType: 'magic',
  looks: {
    // Older now: a pointed hat over the hood, more charms, a crooked staff.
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
    gild: false,
    color: '#9a6ad0',
    height: 1.0,
    projectile: 'orb',
    feel: { weight: 0.6, impact: '#c8a4ee', debris: 'shadow' },
    figure: {
      build: { head: 0.55, legs: 1.9, torso: 1.15, arms: 1.05, bulk: 0.86, hips: 1.0, hunch: 0.12 },
      head: {
        shape: 'long',
        skin: '#d8b08a',
        nose: 'hook',
        eyes: 'dots',
        hair: 'wild',
        hairColor: '#3a2618',
        headwear: 'pointed',
        headwearColor: '#44206e',
      },
      garb: [
        { piece: 'robe', color: '#44206e' },
        { piece: 'beads', color: '#cfc2a0' },
        { piece: 'vials', color: '#6a3aa0' },
        { piece: 'shoulderCape', color: '#6a3aa0' },
      ],
    },
  },
  stats: {
    maxHp: 1140, // health
    armor: 14, // reduces physical damage (basic attacks, bleed)
    magicResist: 28, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 80, // per basic attack
    attackSpeed: 0.72, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'wither_cunning_woman',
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
      role: 'Hunts the enemy the Coven has cursed the most.',
      description:
        'Wither picks the enemy in reach with the most [hex:hex stacks]. If none is hexed, it picks her target.',
    },
  },
  upgrade: ['wise_woman'],
  stars: 2,
  rarity: 'common',
});
