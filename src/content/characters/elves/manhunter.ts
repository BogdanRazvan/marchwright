import { defineCharacter } from '../define';

/** Stalker at two stars: a kill looses a free shot at the next weakest. */
export default defineCharacter({
  id: 'manhunter',
  name: 'Manhunter',
  faction: 'elves',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  targeting: 'lowestHp',
  looks: {
    // A leaf green hood over a masked face, bark brown leathers and a longbow.
    body: 'Rogue',
    props: ['Longbow', 'Rogue_Cape'],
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
    hue: 40,
    accentHue: 105,
    tone: 0.6,
    gild: false,
    color: '#6a9a58',
    height: 1.04,
    projectile: 'bolt',
    feel: { weight: 0.8, impact: '#d8f5b0', debris: 'holy' },
    figure: {
      build: { head: 0.48, legs: 2.25, torso: 1.2, arms: 1.2, bulk: 0.9, hips: 0.8, hunch: 0.14 },
      head: {
        shape: 'gaunt',
        skin: '#e2c0a0',
        nose: 'small',
        brow: 0.6,
        eyes: 'slits',
        ears: 'pointed',
        hair: 'short',
        hairColor: '#28221e',
        mask: 'cloth',
        maskColor: '#28221e',
        headwear: 'hood',
        headwearColor: '#3a7038',
      },
      garb: [
        { piece: 'shoulderCape', color: '#3a7038' },
        { piece: 'bracers', color: '#3a2c20' },
        { piece: 'belt', color: '#3a2c20' },
      ],
    },
  },
  stats: {
    maxHp: 1083, // health
    armor: 14, // reduces physical damage (basic attacks, bleed)
    magicResist: 14, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 720, // degrees per second (fast)
    attackDamage: 128, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'mercy_shot_manhunter',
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
      id: 'blood_trail',
      name: 'Blood Trail',
      role: 'One kill starts the next.',
      description:
        'Always shoots the enemy in reach with the least health. Each kill gives {0.0.0} mana and looses a [dmg:free shot] at the next weakest.',
      headline: 'A kill fires again',
      triggers: [
        {
          trigger: 'onKill',
          steps: [
            { target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 35 } }] },
            {
              target: { kind: 'lowest', team: 'enemies', by: 'hp', maxDistance: 6 },
              effects: [{ type: 'extraAttack' }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['pale_hunter'],
  stars: 2,
  rarity: 'common',
});
