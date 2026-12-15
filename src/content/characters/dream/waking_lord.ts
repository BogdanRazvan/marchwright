import { defineCharacter } from '../define';

/** The Dream Knight at 3 stars (spec 0126): the lord of the waking world, who calls the sleepers back. */
export default defineCharacter({
  id: 'waking_lord',
  name: 'Waking Lord',
  faction: 'dream',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Rectangle_Shield', 'Knight_Cape'],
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
    hue: 250,
    accentHue: 350,
    tone: 0.78,
    gild: true,
    color: '#7a6cb0',
    height: 1.12,
    projectile: null,
    feel: {
      weight: 1.2,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 1.78,
        torso: 1.32,
        arms: 1.12,
        bulk: 1.26,
        hips: 1.08,
        hunch: 0.05,
      },
      head: {
        shape: 'broad',
        skin: '#d8b49a',
        nose: 'broad',
        brow: 0.7,
        jaw: 'heavy',
        eyes: 'glow',
        hair: 'short',
        hairColor: '#d9d6ee',
        beard: 'full',
        headwear: 'crown',
        headwearColor: '#c07a9a',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#3a2f63',
        },
        {
          piece: 'mantle',
          color: '#d9d6ee',
        },
        {
          piece: 'plating',
          color: '#c07a9a',
        },
      ],
    },
  },
  stats: {
    maxHp: 3040,
    armor: 46,
    magicResist: 42,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 205,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'rouse_waking_lord',
      name: 'Rouse',
      headline: 'Wakes and mends allies',
      description:
        'He takes a [shield:{0.0} shield]. He and allies within {1.target.radius} cells wake: sleep, stun and root end, and they heal [heal:{1.1}].',
      steps: [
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
                  value: 18,
                },
              },
              durationSec: 4,
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 2,
            team: 'allies',
            includeCenter: true,
          },
          effects: [
            {
              type: 'rouse',
            },
            {
              type: 'heal',
              amount: {
                pct: {
                  of: 'targetMaxHp',
                  value: 10,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'sleepwalker',
      name: 'Sleepwalker',
      role: 'He has not slept in years.',
      headline: 'Holds the waking world',
      description:
        'He never sleeps and never steps into the Dream. Every [time:{0.intervalSec}s] the enemies next to him must attack him for [time:{0.0.0.durationSec}s].',
      dreamer: {
        seesBoth: true,
        wakeful: true,
      },
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 6,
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
                  type: 'taunt',
                  durationSec: 1.5,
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
