import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'mage_apprentice',
  name: 'Apprentice',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    hue: 270,
    accentHue: 345,
    tone: 1,
    gild: false,
    color: '#8a5cc4',
    height: 1,
    projectile: 'orb',
    feel: {
      weight: 0.8,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.54, legs: 2, torso: 1.15, arms: 0.95, bulk: 0.82, hips: 0.85, hunch: 0 },
      parts: { torso: 'Mage' },
      head: {
        shape: 'long',
        skin: '#cfa98a',
        nose: 'small',
        brow: 0.2,
        eyes: 'dots',
        hair: 'short',
        hairColor: '#5a3a20',
      },
      garb: [
        { piece: 'robe', color: '#3a2448' },
        { piece: 'tome', color: '#3a2018' },
      ],
    },
  },
  stats: {
    maxHp: 450, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 32, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'arcane_bolt',
      name: 'Arcane Bolt',
      description: 'Hurls an arcane bolt at its target for {0.0} true damage.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'true',
              amount: {
                flat: [170, 289, 536, 994],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['adept_apprentice', 'warded_apprentice'],
  stars: 1,
  rarity: 'common',
});
