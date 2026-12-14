import { defineCharacter } from '../define';

/** The Librarian's 2 star (spec 0124): a hooded keeper of the old records. */
export default defineCharacter({
  id: 'archivist',
  name: 'Archivist',
  faction: 'library',
  class: 'vanguard',
  styles: ['tank'],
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
    hue: 85,
    accentHue: 4,
    tone: 0.72,
    gild: false,
    color: '#8a5a3c',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 1.75,
        torso: 1.3,
        arms: 1.08,
        bulk: 1.15,
        hips: 1.07,
        hunch: 0.12,
      },
      head: {
        shape: 'long',
        skin: '#dcab86',
        nose: 'long',
        brow: 0.8,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'bald',
        headwear: 'hood',
        headwearColor: '#eadcb4',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#eadcb4',
        },
        {
          piece: 'pauldrons',
          color: '#7a4e30',
        },
        {
          piece: 'tome',
          color: '#a02a24',
        },
        {
          piece: 'belt',
          color: '#5e4a36',
        },
      ],
    },
  },
  stats: {
    maxHp: 1610,
    armor: 40,
    magicResist: 34,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 107,
    attackSpeed: 0.72,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'shush_archivist',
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
              durationSec: 2.5,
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
                  value: 16,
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
                  durationSec: 2,
                },
                {
                  type: 'taunt',
                  durationSec: 2.5,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['keeper_of_the_closed_stacks'],
  stars: 2,
  rarity: 'common',
});
