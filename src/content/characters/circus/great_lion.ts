import { defineCharacter } from '../define';

/** The Beast Tamer's and the Master of Beasts' great lion (spec 0119). */
export default defineCharacter({
  id: 'great_lion',
  name: 'Great Lion',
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
    tone: 0.55,
    gild: false,
    color: '#c89030',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.2,
      impact: '#ffd27a',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.7,
        legs: 1.4,
        torso: 1.4,
        arms: 1.05,
        bulk: 1.35,
        hips: 1.25,
        hunch: 0.42,
      },
      head: {
        shape: 'broad',
        skin: '#c89030',
        nose: 'snout',
        brow: 1,
        eyes: 'glow',
        eyeColor: '#ffd27a',
        ears: 'big',
        hair: 'mane',
        hairColor: '#5e3e26',
      },
      garb: [
        {
          piece: 'collar',
          color: '#e0b050',
        },
        {
          piece: 'mantle',
          color: '#5e3e26',
        },
      ],
    },
  },
  stats: {
    maxHp: 790,
    armor: 24,
    magicResist: 18,
    moveSpeed: 2.4,
    turnSpeed: 624,
    attackDamage: 70,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 0,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'great_lion_claws',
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
