import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'mage_spellguard',
  name: 'Spellguard',
  faction: 'mages',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Rectangle_Shield'],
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
    hue: 270,
    accentHue: 341,
    tone: 1,
    gild: false,
    color: '#8a5cc4',
    height: 1,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.5, legs: 1.95, torso: 1.25, arms: 1.1, bulk: 1.2, hips: 1.05, hunch: 0 },
      parts: { torso: 'Knight', legs: 'Knight' },
      head: {
        shape: 'broad',
        skin: '#a87a52',
        nose: 'broad',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'short',
        hairColor: '#2a2018',
        beard: 'stubble',
      },
      garb: [
        { piece: 'pauldrons', color: '#4a4058' },
        { piece: 'tabard', color: '#3a2448' },
      ],
    },
  },
  stats: {
    maxHp: 720, // health
    armor: 35, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 44, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'arcane_barrier',
      name: 'Arcane Barrier',
      description: 'Shields itself for {0.0}, then pulses for {1.0} damage to adjacent enemies.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                flat: [165, 280, 520, 965],
                ap: true,
              },
              durationSec: 4,
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                flat: [110, 187, 347, 644],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['adept_spellguard', 'warded_spellguard'],
  stars: 1,
  rarity: 'common',
});
