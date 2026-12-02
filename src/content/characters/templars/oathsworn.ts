import { defineCharacter } from '../define';

/** The Templar paladin line (spec 0046): a young oathsworn knight, bareheaded, sword and badge shield, a white tabard. */
export default defineCharacter({
  id: 'oathsworn',
  name: 'Oathsworn',
  faction: 'templars',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // A young knight sworn to his order: sword, badge shield, a plain white tabard.
    body: 'Knight',
    props: ['1H_Sword', 'Badge_Shield'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    hue: null,
    accentHue: null,
    tone: 1,
    gild: false,
    color: '#f0e6c8',
    height: 1.0,
    projectile: null,
    feel: { weight: 1.0, impact: '#fff2b0', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 1.9, torso: 1.15, arms: 1, bulk: 1, hips: 1, hunch: 0 },
      parts: { torso: 'Knight', legs: 'Knight' },
      head: {
        shape: 'long',
        skin: '#eccaa8',
        nose: 'long',
        brow: 0.35,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#d8b26a',
      },
      garb: [
        { piece: 'tabard', color: '#ece6d6' },
        { piece: 'belt', color: '#5a3e26' },
      ],
    },
  },
  stats: {
    maxHp: 1100, // health
    armor: 50, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 55, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'judgement',
      name: 'Judgement',
      description:
        'Smites his target for {0.0} magic damage: the more he has taken for his allies this fight, the harder it lands.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: { flat: 150, ap: true, pct: { of: 'absorbed', value: 50 } },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'martyrs_oath',
      name: "Martyr's Oath",
      role: 'Takes part of every blow aimed at the allies beside him.',
      description:
        'He takes {oath.share%} of the damage enemies deal to allies within {oath.radius} cell, before their armor. Once a fight, at {oath.lastStand.atPct%} health or a killing blow, he is untouchable for {oath.lastStand.durationSec}s, then heals the allies beside him by {oath.lastStand.healShare%} of all he took for them.',
      oath: {
        share: 0.2,
        radius: 1,
        lastStand: { atPct: 0.3, durationSec: 2, healShare: 0.3 },
      },
    },
  },
  upgrade: ['paladin'],
  stars: 1,
  rarity: 'legendary',
});
