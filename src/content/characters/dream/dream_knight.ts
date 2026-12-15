import { defineCharacter } from '../define';

/** The Dreamwalkers' common tank (spec 0126): he never sleeps, and keeps the waking world while the order dreams. */
export default defineCharacter({
  id: 'dream_knight',
  name: 'Dream Knight',
  faction: 'dream',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Rectangle_Shield'],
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
    accentHue: 330,
    tone: 0.66,
    gild: false,
    color: '#7a6cb0',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 1.2,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.7,
        torso: 1.24,
        arms: 1.06,
        bulk: 1.14,
        hips: 1.04,
        hunch: 0,
      },
      head: {
        shape: 'square',
        skin: '#d8b49a',
        nose: 'broad',
        brow: 0.5,
        jaw: 'strong',
        eyes: 'hollow',
        hair: 'short',
        hairColor: '#2a2446',
        headwear: 'coif',
        headwearColor: '#d9d6ee',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#3a2f63',
        },
        {
          piece: 'belt',
          color: '#c07a9a',
        },
        {
          piece: 'pauldrons',
          color: '#d9d6ee',
        },
      ],
    },
  },
  stats: {
    maxHp: 720,
    armor: 28,
    magicResist: 26,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 52,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'rouse',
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
                  value: 12,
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
                  value: 6,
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
  upgrade: ['somnambulist'],
  stars: 1,
  rarity: 'common',
});
