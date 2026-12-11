import { defineCharacter } from '../define';

/** Bladedancer at three stars: the whirl leaps on to three more enemies. */
export default defineCharacter({
  id: 'moonblade',
  name: 'Moonblade',
  faction: 'elves',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    // White hair to the waist, a moon pale circlet and cape, two long swords.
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
    hue: 115,
    accentHue: null,
    tone: 1.1,
    gild: true,
    color: '#bca0ff',
    height: 1.1,
    projectile: null,
    feel: { weight: 0.75, impact: '#d8f5b0', debris: 'nature' },
    figure: {
      build: { head: 0.46, legs: 2.4, torso: 1.3, arms: 1.15, bulk: 0.9, hips: 0.75, hunch: 0 },
      head: {
        shape: 'gaunt',
        skin: '#ecd0b4',
        nose: 'small',
        eyes: 'glow',
        eyeColor: '#f2ecff',
        ears: 'pointed',
        hair: 'long',
        hairColor: '#f4f0e8',
        headwear: 'crown',
        headwearColor: '#f2ecff',
      },
      garb: [
        { piece: 'sash', color: '#3a7038' },
        { piece: 'bracers', color: '#e0b050' },
        { piece: 'spikedPauldrons', color: '#bca0ff' },
      ],
    },
  },
  stats: {
    maxHp: 2800, // health
    armor: 28, // reduces physical damage (basic attacks, bleed)
    magicResist: 26, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.8, // cells per second
    turnSpeed: 624, // degrees per second (fast)
    attackDamage: 205, // per basic attack
    attackSpeed: 1.0, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'whirling_blades_moon',
      name: 'Whirling Blades',
      description:
        'All adjacent enemies: [dmg:{0.0}]. Dodges [buff:+{1.0.buff.stats.flat.dodgeChance%}] for [time:{1.0.buff.durationSec}s]. Then leaps to {2.0.count} more enemies, cutting around each: [dmg:{2.0.steps.0.effects.0.amount}].',
      headline: 'Leap and cut',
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
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'chainLeap',
              count: 3,
              everySec: 0.5,
              steps: [
                {
                  target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'physical',
                      amount: { pct: { of: 'selfAttackDamage', value: 100 } },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'moonlit_dance',
      name: 'Moonlit Dance',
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
