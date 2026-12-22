import { defineCharacter } from '../define';

/** The Elves' duelist: two curved swords, hard to hit, and every dodge is answered. */
export default defineCharacter({
  id: 'bladedancer',
  name: 'Bladedancer',
  faction: 'elves',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    // Long silver hair, leaf green leathers and a curved sword in each hand.
    body: 'Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Dualwield_Melee_Attack_Slice',
      attack2: 'Dualwield_Melee_Attack_Stab',
      attack3: '1H_Melee_Attack_Slice_Diagonal',
      cast: 'Dualwield_Melee_Attack_Chop',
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
    hue: 110,
    accentHue: null,
    tone: 0.9,
    gild: false,
    color: '#6a9a58',
    height: 1.02,
    projectile: null,
    feel: { weight: 0.75, impact: '#d8f5b0', debris: 'nature' },
    figure: {
      build: { head: 0.46, legs: 2.35, torso: 1.2, arms: 1.1, bulk: 0.8, hips: 0.75, hunch: 0 },
      head: {
        shape: 'gaunt',
        skin: '#ecd0b4',
        nose: 'small',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'long',
        hairColor: '#e8e4da',
        headwear: 'circlet',
        headwearColor: '#62a548',
      },
      garb: [
        { piece: 'sash', color: '#3a7038' },
        { piece: 'bracers', color: '#a87a2c' },
        { piece: 'greaves', color: '#3a7038' },
      ],
    },
  },
  stats: {
    maxHp: 620, // health
    armor: 12, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.8, // cells per second
    turnSpeed: 624, // degrees per second (fast)
    attackDamage: 40, // per basic attack
    attackSpeed: 1.0, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'whirling_blades',
      name: 'Whirling Blades',
      description:
        'Cuts all adjacent enemies for [dmg:{0.0}] and gains [buff:+{1.0.buff.stats.flat.dodgeChance%} dodge chance] for [time:{1.0.buff.durationSec}s].',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 150 } },
            },
          ],
        },
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'whirling',
                durationSec: 3,
                stacking: 'refresh',
                stats: { flat: { dodgeChance: 0.3 } },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'leaf_dance',
      name: 'Leaf Dance',
      role: 'Slips the blow, then answers it.',
      description:
        '[shield:Dodges {stats.flat.dodgeChance%}] of basic attacks. Each dodged melee attack is answered with a [dmg:free strike back].',
      stats: { flat: { dodgeChance: 0.3 } },
      triggers: [
        {
          trigger: 'onDodge',
          fromMelee: true,
          steps: [{ target: { kind: 'eventSource' }, effects: [{ type: 'extraAttack' }] }],
        },
      ],
    },
  },
  upgrade: ['swordsinger'],
  stars: 1,
  rarity: 'rare',
});
