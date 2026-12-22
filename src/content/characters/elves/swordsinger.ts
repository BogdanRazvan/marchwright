import { defineCharacter } from '../define';

/** Bladedancer at two stars: a dodged shot is answered with a leap to the shooter. */
export default defineCharacter({
  id: 'swordsinger',
  name: 'Swordsinger',
  faction: 'elves',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    // A long silver braid, linen and leaf green, a cape and two curved swords.
    body: 'Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand', 'Rogue_Cape'],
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
    tone: 1,
    gild: false,
    color: '#6a9a58',
    height: 1.06,
    projectile: null,
    feel: { weight: 0.75, impact: '#d8f5b0', debris: 'nature' },
    figure: {
      build: { head: 0.46, legs: 2.35, torso: 1.25, arms: 1.1, bulk: 0.85, hips: 0.75, hunch: 0 },
      head: {
        shape: 'gaunt',
        skin: '#ecd0b4',
        nose: 'small',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'braid',
        hairColor: '#e8e4da',
        headwear: 'circlet',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'sash', color: '#62a548' },
        { piece: 'bracers', color: '#e0b050' },
        { piece: 'shoulderCape', color: '#f2ead6' },
      ],
    },
  },
  stats: {
    maxHp: 1610, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.8, // cells per second
    turnSpeed: 624, // degrees per second (fast)
    attackDamage: 117, // per basic attack
    attackSpeed: 1.0, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'whirling_blades_singer',
      name: 'Whirling Blades',
      description:
        'All adjacent enemies: [dmg:{0.0}]. Dodges [buff:+{1.0.buff.stats.flat.dodgeChance%}] for [time:{1.0.buff.durationSec}s].',
      headline: 'Spinning cut',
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
      id: 'wind_dance',
      name: 'Wind Dance',
      role: 'No archer is out of reach.',
      description:
        '[shield:Dodges {stats.flat.dodgeChance%}] of attacks. A dodged melee attack earns a free strike back; a dodged shot, a [dmg:leap to the shooter and a strike], at most every [time:{1.cooldownSec}s].',
      headline: 'Dodge and leap back',
      stats: { flat: { dodgeChance: 0.3 } },
      triggers: [
        {
          trigger: 'onDodge',
          fromMelee: true,
          steps: [{ target: { kind: 'eventSource' }, effects: [{ type: 'extraAttack' }] }],
        },
        {
          trigger: 'onDodge',
          fromRanged: true,
          cooldownSec: 2,
          steps: [{ target: { kind: 'eventSource' }, effects: [{ type: 'leap' }, { type: 'extraAttack' }] }],
        },
      ],
    },
  },
  upgrade: ['moonblade'],
  stars: 2,
  rarity: 'rare',
});
