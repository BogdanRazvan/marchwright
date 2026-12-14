import { defineCharacter } from '../define';

/** The Lion Tamer's lion (spec 0119). */
export default defineCharacter({
  id: 'circus_lion',
  name: 'Lion',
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
    tone: 0.7,
    gild: false,
    color: '#d8a040',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.2,
      impact: '#ffd27a',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.66,
        legs: 1.35,
        torso: 1.35,
        arms: 1.0,
        bulk: 1.25,
        hips: 1.2,
        hunch: 0.4,
      },
      head: {
        shape: 'broad',
        skin: '#d8a040',
        nose: 'snout',
        brow: 0.8,
        eyes: 'slits',
        ears: 'big',
        hair: 'mane',
        hairColor: '#8a5a20',
      },
      garb: [
        {
          piece: 'collar',
          color: '#c8302a',
        },
      ],
    },
  },
  stats: {
    maxHp: 350,
    armor: 16,
    magicResist: 12,
    moveSpeed: 2.4,
    turnSpeed: 624,
    attackDamage: 34,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 0,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'circus_lion_claws',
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
