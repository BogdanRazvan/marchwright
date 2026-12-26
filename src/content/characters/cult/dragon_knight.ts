import { defineCharacter } from '../define';

/** The top of the Scale Guard line (spec 0122): his leap lands hard. */
export default defineCharacter({
  id: 'dragon_knight',
  name: 'Dragon Knight',
  faction: 'cult',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  cost: 12,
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
    hue: 8,
    accentHue: 40,
    tone: 0.72,
    gild: true,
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
        head: 0.5,
        legs: 1.75,
        torso: 1.45,
        arms: 1.25,
        bulk: 1.3,
        hips: 1.15,
        hunch: 0.15,
      },
      head: {
        shape: 'broad',
        skin: '#c89670',
        nose: 'broad',
        brow: 1.0,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#ffb040',
        hair: 'short',
        hairColor: '#2a1e18',
        beard: 'braided',
        headwear: 'greathelm',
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
        {
          piece: 'spikedPauldrons',
          color: '#4a4542',
        },
        {
          piece: 'shoulderCape',
          color: '#a8321f',
        },
      ],
    },
  },
  stats: {
    maxHp: 3700,
    armor: 62,
    magicResist: 36,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 196,
    attackSpeed: 0.75,
    range: 1,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'wyrmshield_dragon_knight',
      name: 'Wyrmshield',
      description:
        'He and the egg or dragon get [time:{0.0.durationSec}s] [shield:shields of {0.0.amount.pct.value}% of his max HP]; whoever breaks one takes [burn:{0.0.onBreak.0.effects.0.perSec}] for [time:{0.0.onBreak.0.effects.0.durationSec}s]. Enemies next to him [stun:must attack him for {2.0}s].',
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
              onBreak: [
                {
                  target: { kind: 'eventSource' },
                  effects: [
                    {
                      type: 'ailment',
                      element: 'fire',
                      dps: { flat: 40 },
                      stacks: 2,
                    },
                  ],
                },
              ],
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
              onBreak: [
                {
                  target: { kind: 'eventSource' },
                  effects: [
                    {
                      type: 'ailment',
                      element: 'fire',
                      dps: { flat: 40 },
                      stacks: 2,
                    },
                  ],
                },
              ],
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
              durationSec: 2.5,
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
        'When an enemy attacks the egg or hatched dragon, he leaps at it for [dmg:{0.0.1}] and [stun:stuns it for {0.0.2}s], at most once every [time:{0.cooldownSec}s].',
      triggers: [
        {
          trigger: 'onAllyAttacked',
          allyEgg: true,
          orDragon: true,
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
                      value: 220,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
