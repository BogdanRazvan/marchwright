import { defineCharacter } from '../define';

/** A Counting Sheep's dream sheep (spec 0126): its soft fleece makes the enemies next to it drowsy. */
export default defineCharacter({
  id: 'dream_sheep',
  name: 'Dream Sheep',
  faction: 'dream',
  styles: ['tank'],
  pool: 'summon',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Mage',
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
    hue: 270,
    accentHue: 330,
    tone: 0.66,
    gild: false,
    color: '#7a6cb0',
    height: 0.8,
    projectile: null,
    feel: {
      weight: 0.9,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.66,
        legs: 1.32,
        torso: 1.12,
        arms: 0.86,
        bulk: 1.36,
        hips: 1.3,
        hunch: 0.4,
      },
      head: {
        shape: 'round',
        skin: '#2a2446',
        nose: 'snout',
        brow: 0,
        jaw: 'none',
        eyes: 'dots',
        ears: 'big',
        hair: 'wild',
        hairColor: '#f0ece0',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#f0ece0',
        },
        {
          piece: 'collar',
          color: '#c07a9a',
        },
      ],
    },
  },
  stats: {
    maxHp: 420,
    armor: 16,
    magicResist: 16,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 24,
    attackSpeed: 0.8,
    range: 1,
    maxMana: 0,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'sheep_idle',
      name: 'Dream Sheep',
      headline: 'Grazes beside him',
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
      id: 'drowsy_fleece',
      name: 'Drowsy Fleece',
      role: 'Soft as a pillow.',
      headline: 'Makes foes drowsy',
      description:
        'Every [time:{0.intervalSec}s] the enemies next to it grow drowsy: [buff:{0.0.0.buff.stats.pct.attackSpeed}% attack speed] for [time:{0.0.0.buff.durationSec}s], up to {0.0.0.buff.maxStacks} times.',
      dreamer: {
        seesBoth: true,
      },
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 1,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'enemies',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'fleece',
                    durationSec: 2,
                    stacking: 'stack',
                    maxStacks: 5,
                    stats: {
                      pct: {
                        attackSpeed: -5,
                        moveSpeed: -8,
                      },
                    },
                  },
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
