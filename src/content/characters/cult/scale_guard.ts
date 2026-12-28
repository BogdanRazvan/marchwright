import { defineCharacter } from '../define';

/** The Dragon Cult's common tank (spec 0122): sworn to the egg. */
export default defineCharacter({
  id: 'scale_guard',
  name: 'Scale Guard',
  faction: 'cult',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Round_Shield'],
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
    hue: 12,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#a8321f',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#ffb060',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 1.7,
        torso: 1.35,
        arms: 1.15,
        bulk: 1.2,
        hips: 1.1,
        hunch: 0.1,
      },
      head: {
        shape: 'square',
        skin: '#d0a07a',
        nose: 'broad',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#3a2a20',
        beard: 'stubble',
        headwear: 'coif',
        headwearColor: '#4a4542',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#a8321f',
        },
        {
          piece: 'belt',
          color: '#4a2e1e',
        },
      ],
    },
  },
  stats: {
    maxHp: 916,
    armor: 38,
    magicResist: 20,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 53,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'wyrmshield',
      name: 'Wyrmshield',
      description:
        'He and the egg or hatched dragon each get a [shield:shield worth {0.0.amount.pct.value}% of his max HP] for [time:{0.0.durationSec}s]. Enemies next to him must attack him for [time:{2.0}s].',
      steps: [
        {
          target: {
            kind: 'egg',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'selfMaxHp',
                  value: 15,
                },
              },
              durationSec: 5,
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'selfMaxHp',
                  value: 15,
                },
              },
              durationSec: 5,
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
              type: 'taunt',
              durationSec: 1.5,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'sworn_to_the_egg',
      name: 'Sworn to the Egg',
      role: 'Guards the egg and the back row.',
      description:
        'When an enemy attacks the egg, or a melee enemy a ranged ally, he leaps at it for [dmg:{0.0.1}], at most once every [time:{0.cooldownSec}s].',
      triggers: [
        {
          trigger: 'onAllyAttacked',
          allyEgg: true,
          orShooter: true,
          cooldownSec: 4,
          steps: [
            {
              target: {
                kind: 'eventSource',
              },
              effects: [
                {
                  type: 'leap',
                },
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 150,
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
  upgrade: ['wyrm_guard'],
  stars: 1,
  rarity: 'common',
});
