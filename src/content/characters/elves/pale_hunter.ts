import { defineCharacter } from '../define';

/** Stalker at three stars: kills the badly wounded outright, and casts again on every kill. */
export default defineCharacter({
  id: 'pale_hunter',
  name: 'Pale Hunter',
  faction: 'elves',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  targeting: 'lowestHp',
  looks: {
    // Long white hair, a pale bone mask, a linen cape and a black longbow.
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
    hue: 90,
    accentHue: 105,
    tone: 0.9,
    gild: true,
    color: '#c8e0b0',
    height: 1.08,
    projectile: 'bolt',
    feel: { weight: 0.8, impact: '#d8f5b0', debris: 'holy' },
    figure: {
      build: { head: 0.48, legs: 2.35, torso: 1.25, arms: 1.2, bulk: 0.95, hips: 0.8, hunch: 0.1 },
      head: {
        shape: 'gaunt',
        skin: '#ecdccc',
        nose: 'none',
        brow: 0.6,
        eyes: 'glow',
        eyeColor: '#e6f8ff',
        ears: 'pointed',
        hair: 'long',
        hairColor: '#f4f0e8',
        mask: 'bone',
        maskColor: '#ece0c4',
        headwear: 'cowl',
        headwearColor: '#d8d0bc',
      },
      garb: [
        { piece: 'shoulderCape', color: '#d8d0bc' },
        { piece: 'bracers', color: '#3a7038' },
        { piece: 'scarf', color: '#3a7038' },
      ],
    },
  },
  stats: {
    maxHp: 1940, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 18, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 720, // degrees per second (fast)
    attackDamage: 275, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'mercy_shot_pale',
      name: 'Mercy Shot',
      description:
        '[dmg:{0.0}], [dmg:+{0.0.lowHpBonusPct}%] on an enemy under half health. Under {0.0.executeBelowPct}% it [dmg:kills outright].',
      headline: 'Execute the wounded',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 150 } },
              lowHpBonusPct: 100,
              executeBelowPct: 15,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'death_scent',
      name: 'Scent of Death',
      role: 'One kill starts the next.',
      description:
        'Always shoots the enemy in reach with the least health. Each kill refills his mana and looses a [dmg:free shot] at the next weakest.',
      headline: 'Kills chain on',
      triggers: [
        {
          trigger: 'onKill',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'gainMana', amount: { pct: { of: 'selfMaxMana', value: 100 } } }],
            },
            {
              target: { kind: 'lowest', team: 'enemies', by: 'hp', maxDistance: 6 },
              effects: [{ type: 'extraAttack' }],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
