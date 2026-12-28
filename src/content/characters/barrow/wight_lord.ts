import { defineCharacter } from '../define';

/** The Barrow Host (spec 0050): the Wight Lord, a gilded barrow king in a long grave cloak. */
export default defineCharacter({
  id: 'wight_lord',
  name: 'Wight Lord',
  faction: 'barrow',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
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
    gild: true,
    color: '#c8d6aa',
    height: 1.08,
    projectile: null,
    feel: { weight: 0.9, impact: '#d8e2c4', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 2.05, torso: 1.3, arms: 1.25, bulk: 1.1, hips: 1, hunch: 0.1 },
      head: 'own',
      garb: [
        { piece: 'mantle', color: '#26301f' },
        { piece: 'spikedPauldrons', color: '#6c6048' },
        { piece: 'gorget', color: '#9aa98a' },
      ],
    },
  },
  stats: {
    maxHp: 3960, // health
    armor: 26, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 296, // per basic attack
    attackSpeed: 0.95, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 40, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'chill_touch_lord',
      name: 'Siphon Power',
      description:
        "Strikes his target for [dmg:{0.0} damage] and [buff:steals its buffs]. For [time:{0.1.buff.durationSec}s], that enemy's attacks deal [weak:{-0.1.buff.stats.pct.attackDamage}% less damage].",
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 170 } },
            {
              type: 'buff',
              buff: {
                id: 'chill_touch',
                durationSec: 3,
                stacking: 'refresh',
                stats: { pct: { attackDamage: -30 } },
              },
            },
            { type: 'stealBuffs' },
          ],
        },
      ],
    },
    passive: {
      id: 'stolen_strength',
      name: 'Stolen Strength',
      role: 'The stronger his victim, the harder he strikes.',
      description:
        'Each Siphon Power [buff:adds the attack damage its target loses to his own] until combat ends, stacking. Your summons on the board each gain [buff:{strengthShare}%] of it too.',
      stolenStrength: true,
      strengthShare: 30,
    },
  },
  upgrade: [],
  /** Barrow Host lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
