import { defineCharacter } from '../define';

/** The Master of Beasts' dancing bear (spec 0119). */
export default defineCharacter({
  id: 'circus_bear',
  name: 'Dancing Bear',
  faction: 'circus',
  styles: ['tank', 'dps'],
  pool: 'summon',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: [],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Cheer',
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
    accentHue: null,
    tone: 0.4,
    gild: false,
    color: '#6a4228',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.2,
      impact: '#ffd27a',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.68,
        legs: 1.4,
        torso: 1.45,
        arms: 1.2,
        bulk: 1.45,
        hips: 1.4,
        hunch: 0.3,
      },
      head: {
        shape: 'round',
        skin: '#6a4228',
        nose: 'snout',
        brow: 0.6,
        eyes: 'dots',
        ears: 'big',
        hair: 'wild',
        hairColor: '#4a2e1e',
        headwear: 'pointed',
        headwearColor: '#d0345a',
      },
      garb: [
        {
          piece: 'collar',
          color: '#d0345a',
        },
        {
          piece: 'scarf',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 1000,
    armor: 36,
    magicResist: 22,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 75,
    attackSpeed: 0.6,
    range: 1,
    maxMana: 0,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'circus_bear_claws',
      name: 'Claws',
      description: 'A trained beast: it fights with what it was born with.',
      headline: 'Bites and mauls',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'gainMana',
              amount: {
                flat: 0,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'unique',
});
