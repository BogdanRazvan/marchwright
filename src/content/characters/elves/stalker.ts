import { defineCharacter } from '../define';

/** The Elves' finisher: an archer who always shoots the weakest enemy in reach. */
export default defineCharacter({
  id: 'stalker',
  name: 'Stalker',
  faction: 'elves',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  // Kept out of runs until the line can evolve, like the Swiftbow (2026-12-10).
  unlocked: false,
  targeting: 'lowestHp',
  looks: {
    // Black hair tied back, a leaf green mask, bark brown leathers and a longbow.
    body: 'Rogue',
    props: ['Longbow'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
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
    hue: 30,
    accentHue: 105,
    tone: 0.6,
    gild: false,
    color: '#6a9a58',
    height: 1,
    projectile: 'bolt',
    feel: { weight: 0.8, impact: '#d8f5b0', debris: 'holy' },
    figure: {
      build: { head: 0.48, legs: 2.25, torso: 1.15, arms: 1.2, bulk: 0.85, hips: 0.8, hunch: 0.12 },
      head: {
        shape: 'gaunt',
        skin: '#e2c0a0',
        nose: 'small',
        brow: 0.5,
        eyes: 'slits',
        ears: 'pointed',
        hair: 'topknot',
        hairColor: '#28221e',
        mask: 'cloth',
        maskColor: '#3a7038',
      },
      garb: [
        { piece: 'scarf', color: '#3a7038' },
        { piece: 'bracers', color: '#3a2c20' },
        { piece: 'belt', color: '#3a2c20' },
      ],
    },
  },
  stats: {
    maxHp: 490, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 720, // degrees per second (fast)
    attackDamage: 56, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'mercy_shot',
      name: 'Mercy Shot',
      description: '[dmg:{0.0}], [dmg:+{0.0.lowHpBonusPct}%] on an enemy under half health.',
      headline: 'Finish the wounded',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 150 } },
              lowHpBonusPct: 100,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'scent_of_blood',
      name: 'Scent of Blood',
      role: 'Picks off whoever is closest to death.',
      description: 'Always shoots the enemy in reach with the least health. Each kill gives {0.0.0} mana.',
      headline: 'Hunts the weakest',
      triggers: [
        {
          trigger: 'onKill',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 35 } }] }],
        },
      ],
    },
  },
  upgrade: [],
  // The line's 2 and 3 star units are not made yet.
  lineEnds: true,
  stars: 1,
  rarity: 'common',
});
