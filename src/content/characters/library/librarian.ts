import { defineCharacter } from '../define';

/** The Living Library's common tank (spec 0124): one look, and the whole room goes quiet. */
export default defineCharacter({
  id: 'librarian',
  name: 'Librarian',
  faction: 'library',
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
    hue: 68,
    accentHue: 4,
    tone: 0.72,
    gild: false,
    color: '#8a5a3c',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.72,
        torso: 1.25,
        arms: 1.05,
        bulk: 1.1,
        hips: 1.05,
        hunch: 0.08,
      },
      head: {
        shape: 'square',
        skin: '#ecc8a8',
        nose: 'small',
        brow: 0.7,
        jaw: 'strong',
        eyes: 'slits',
        hair: 'bun',
        hairColor: '#443a32',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#eadcb4',
        },
        {
          piece: 'belt',
          color: '#7a4e30',
        },
        {
          piece: 'tome',
          color: '#a02a24',
        },
      ],
    },
  },
  stats: {
    maxHp: 760,
    armor: 28,
    magicResist: 26,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 56,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'shush',
      name: 'Shush',
      headline: 'Silence all around',
      description:
        'Every enemy within {0.target.radius} cells is silenced for [time:{0.0.durationSec}s], and he takes a [shield:{1.0} shield] for [time:{1.0.durationSec}s].',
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
              durationSec: 2,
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
                  value: 12,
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
                  durationSec: 1.5,
                },
                {
                  type: 'taunt',
                  durationSec: 2,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['archivist'],
  stars: 1,
  rarity: 'common',
});
