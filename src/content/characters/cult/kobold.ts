import { defineCharacter } from '../define';

/** The Kobold Digger's crew (spec 0122): small, quick, and it feeds the egg. */
export default defineCharacter({
  id: 'kobold',
  name: 'Kobold',
  faction: 'cult',
  styles: ['dps'],
  pool: 'summon',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife'],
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
    hue: 34,
    accentHue: null,
    tone: 0.72,
    gild: false,
    color: '#a8321f',
    height: 0.75,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#d2a43a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.7,
        legs: 1.3,
        torso: 1.0,
        arms: 0.9,
        bulk: 0.75,
        hips: 0.8,
        hunch: 0.4,
      },
      head: {
        shape: 'long',
        skin: '#b8783e',
        nose: 'snout',
        brow: 0.4,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#f0c040',
        ears: 'big',
        hair: 'bald',
      },
      garb: [
        {
          piece: 'loincloth',
          color: '#a8321f',
        },
        {
          piece: 'satchel',
          color: '#7a4e30',
        },
      ],
    },
  },
  stats: {
    maxHp: 300,
    armor: 10,
    magicResist: 8,
    moveSpeed: 2.2,
    turnSpeed: 624,
    attackDamage: 26,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 0,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'kobold_idle',
      name: 'Kobold',
      headline: 'Bites and steals',
      description: 'Casts nothing.',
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
    passive: {
      id: 'shinies',
      name: 'Shinies',
      role: 'Steals for the egg.',
      headline: 'Feeds the egg',
      description: 'Each of its hits feeds the egg {0.0.0.amount}, and its death {1.0.0.amount}.',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'egg',
              },
              effects: [
                {
                  type: 'feedEgg',
                  amount: 4,
                },
              ],
            },
          ],
        },
        {
          trigger: 'onDeath',
          steps: [
            {
              target: {
                kind: 'egg',
              },
              effects: [
                {
                  type: 'feedEgg',
                  amount: 10,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
