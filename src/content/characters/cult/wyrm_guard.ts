import { defineCharacter } from '../define';

/** The Scale Guard evolved (spec 0122): his leap stuns. */
export default defineCharacter({
  id: 'wyrm_guard',
  name: 'Wyrm Guard',
  faction: 'cult',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Round_Shield', 'Knight_Cape'],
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
    hue: 10,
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
        head: 0.51,
        legs: 1.72,
        torso: 1.4,
        arms: 1.2,
        bulk: 1.25,
        hips: 1.12,
        hunch: 0.12,
      },
      head: {
        shape: 'square',
        skin: '#d0a07a',
        nose: 'broad',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'short',
        hairColor: '#3a2a20',
        beard: 'full',
        headwear: 'crest',
        headwearColor: '#a8321f',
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
        {
          piece: 'pauldrons',
          color: '#4a4542',
        },
      ],
    },
  },
  stats: {
    maxHp: 1820,
    armor: 50,
    magicResist: 28,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 98,
    attackSpeed: 0.72,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'wyrmshield_wyrm_guard',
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
              durationSec: 2,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'sworn_to_the_egg',
      name: 'Sworn to the Egg',
      role: 'Never lets the egg be touched.',
      description:
        'When an enemy attacks the egg, he leaps at that enemy and hits it for [dmg:{0.0.1}] and [stun:stuns it for {0.0.2}s]. This happens at most once every [time:{0.cooldownSec}s].',
      triggers: [
        {
          trigger: 'onAllyAttacked',
          allyEgg: true,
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
                      value: 170,
                    },
                  },
                },
                {
                  type: 'stun',
                  durationSec: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['dragon_knight'],
  stars: 2,
  rarity: 'common',
});
