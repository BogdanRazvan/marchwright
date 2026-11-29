import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'mage_archmage',
  name: 'Archmage',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Wand', 'Spellbook'],
    clips: {
      idle: 'Idle',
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
    hue: 222,
    accentHue: 312,
    tone: 1.15,
    gild: false,
    color: '#8a5cc4',
    height: 1.08,
    projectile: 'orb',
    feel: {
      weight: 0.8,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.52, legs: 1.9, torso: 1.2, arms: 1, bulk: 0.85, hips: 0.9, hunch: 0.25 },
      parts: { torso: 'Mage', arms: 'Mage' },
      head: {
        shape: 'gaunt',
        skin: '#d8c0a8',
        nose: 'hook',
        brow: 0.9,
        eyes: 'dots',
        hair: 'long',
        hairColor: '#d8d0c4',
        beard: 'long',
        headwear: 'pointed',
        headwearColor: '#1a1c2e',
      },
      garb: [
        { piece: 'robe', color: '#1a1c2e' },
        { piece: 'belt', color: '#2a1e14' },
      ],
    },
  },
  stats: {
    maxHp: 666, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 47, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
    magicPen: 0.4,
  },
  abilities: {
    cast: {
      id: 'arcane_storm',
      name: 'Arcane Storm',
      description: 'Calls down arcane fire on {0.target.count} random enemies for {0.0} true damage each.',
      steps: [
        {
          target: {
            kind: 'random',
            team: 'enemies',
            count: [3, 3, 4, 5],
          },
          effects: [
            {
              type: 'damage',
              damageType: 'true',
              amount: {
                flat: [170, 255, 465, 790],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['adept_archmage', 'warded_archmage'],
  stars: 1,
  rarity: 'unique',
});
