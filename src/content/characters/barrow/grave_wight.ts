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
    maxHp: 1640, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 22, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 135, // per basic attack
    attackSpeed: 0.95, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 40, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'chill_touch_grave',
      name: 'Siphon Power',
      description:
        "Strikes his target for [dmg:{0.0} damage] and [buff:steals its buffs]. For [time:{0.1.buff.durationSec}s], that enemy's attacks deal [weak:{-0.1.buff.stats.pct.attackDamage}% less damage].",
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 90 } },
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
        'Each Siphon Power [buff:adds the attack damage its target loses to his own] until combat ends. This stacks with every cast, even on the same enemy.',
      stolenStrength: true,
    },
  },
  upgrade: ['wight_lord'],
  stars: 2,
  rarity: 'common',
});
