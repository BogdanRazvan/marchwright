import { defineCharacter } from '../define';

/** The Librarian's 3 star (spec 0124): the guard of the books no one may read. */
export default defineCharacter({
  id: 'keeper_of_the_closed_stacks',
  name: 'Keeper of the Closed Stacks',
  faction: 'library',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Sword', 'Knight_Cape'],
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
    hue: 102,
    accentHue: 4,
    tone: 0.72,
    gild: true,
    color: '#8a5a3c',
    height: 1.2,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 1.78,
        torso: 1.35,
        arms: 1.12,
        bulk: 1.2,
        hips: 1.1,
        hunch: 0.1,
      },
      head: {
        shape: 'broad',
        skin: '#c8a07a',
        nose: 'broad',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'visor',
        eyeColor: '#9ad8ff',
        hair: 'bald',
        headwear: 'greathelm',
        headwearColor: '#66605c',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#eadcb4',
        },
        {
          piece: 'pauldrons',
          color: '#66605c',
        },
        {
          piece: 'chains',
          color: '#e0b050',
        },
        {
          piece: 'tome',
          color: '#a02a24',
        },
      ],
    },
  },
  stats: {
    maxHp: 3030,
    armor: 46,
    magicResist: 42,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 215,
    attackSpeed: 0.75,
    range: 1,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'shush_keeper_of_the_closed_stacks',
      name: 'Shush',
      headline: 'Silence all around',
      description:
        'Every enemy within {0.target.radius} cells is silenced for [time:{0.0.durationSec}s], and he takes a [shield:{1.0} shield] for [time:{1.0.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 2,
            team: 'enemies',
          },
          effects: [
            {
              type: 'silence',
              durationSec: 3,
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
                  value: 20,
                },
              },
              durationSec: 4,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'quiet_please',
      name: 'Quiet, Please',
      role: 'No one speaks in his stacks.',
      headline: 'Hushes when hurt',
      description:
        'The first time he falls under half health, every enemy next to him is silenced for [time:{0.0.0.durationSec}s] and taunted for [time:{0.0.1.durationSec}s].',
      triggers: [
        {
          trigger: 'onLowHealth',
          hpThreshold: 0.5,
          oncePerBattle: true,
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
                  type: 'silence',
                  durationSec: 2.5,
                },
                {
                  type: 'taunt',
                  durationSec: 3,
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
