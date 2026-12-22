import { defineCharacter } from '../define';

/** The Barrow Host (spec 0050): a grave wight in a mouldering cloak, its helm crowned with rust. */
export default defineCharacter({
  id: 'grave_wight',
  name: 'Grave Wight',
  faction: 'barrow',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['Sword', 'Skeleton_Warrior_Helmet', 'Skeleton_Warrior_Cloak'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Diagonal',
      attack3: '1H_Melee_Attack_Stab',
      cast: '1H_Melee_Attack_Jump_Chop',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_C_Skeletons',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 95,
    accentHue: 140,
    tone: 0.6,
    gild: false,
    color: '#b9c7a0',
    height: 1.04,
    projectile: null,
    feel: { weight: 0.9, impact: '#d8e2c4', debris: 'holy' },
    figure: {
      build: { head: 0.53, legs: 2.0, torso: 1.25, arms: 1.2, bulk: 1.0, hips: 1, hunch: 0.15 },
      head: 'own',
      garb: [
        { piece: 'mantle', color: '#2e3a28' },
        { piece: 'pauldrons', color: '#5a5040' },
        { piece: 'beads', color: '#9aa98a' },
      ],
    },
  },
  stats: {
    maxHp: 1870, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 22, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 142, // per basic attack
    attackSpeed: 0.95, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'chill_touch_grave',
      name: 'Chill Touch',
      description:
        "Strikes his target for [dmg:{0.0} damage]. For [time:{0.1.buff.durationSec}s], that enemy's attacks deal [weak:{-0.1.buff.stats.pct.attackDamage}% less damage].",
      headline: 'Weakening hit',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 180 } },
            {
              type: 'buff',
              buff: {
                id: 'chill_touch',
                durationSec: 3,
                stacking: 'refresh',
                stats: { pct: { attackDamage: -20 } },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'drain',
      name: 'Drain',
      role: 'Feeds on the living: heals from every blow.',
      description:
        'Attacks [heal:heal him {stats.flat.lifeSteal}%] of damage dealt; double on enemies under half health.',
      headline: 'Heals on hit',
      stats: { flat: { lifeSteal: 20 } },
    },
  },
  upgrade: ['wight_lord'],
  stars: 2,
  rarity: 'common',
});
