import { defineCharacter } from '../define';

/** The Dream Knight at 2 stars (spec 0126): he fights with his eyes shut, and never misses a blow. */
export default defineCharacter({
  id: 'somnambulist',
  name: 'Somnambulist',
  faction: 'dream',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 4,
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
    accentHue: 340,
    tone: 0.72,
    gild: false,
    color: '#7a6cb0',
    height: 1.08,
    projectile: null,
    feel: {
      weight: 1.2,
      impact: '#c07a9a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 1.74,
        torso: 1.28,
        arms: 1.1,
        bulk: 1.2,
        hips: 1.06,
        hunch: 0.1,
      },
      head: {
        shape: 'square',
        skin: '#d8b49a',
        nose: 'broad',
        brow: 0.6,
        jaw: 'heavy',
        eyes: 'visor',
        hair: 'bald',
        headwear: 'greathelm',
        headwearColor: '#d9d6ee',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#3a2f63',
        },
        {
          piece: 'pauldrons',
          color: '#d9d6ee',
        },
        {
          piece: 'greaves',
          color: '#c07a9a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1620,
    armor: 40,
    magicResist: 34,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 104,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 80,
    startingMana: 25,
  },
  abilities: {
    cast: {
      id: 'rouse_somnambulist',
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
                  value: 15,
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
                  value: 8,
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
  upgrade: ['waking_lord'],
  stars: 2,
  rarity: 'common',
});
