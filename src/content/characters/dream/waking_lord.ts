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
    maxHp: 2918,
    armor: 46,
    magicResist: 42,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 197,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'rouse_waking_lord',
      name: 'Rouse',
      description:
        "Gains a [time:{0.0.durationSec}s] [shield:shield of {0.0}]; who breaks it sleeps [time:{0.0.onBreak.0.effects.0.durationSec}s]. Allies within {1.target.radius} cells [heal:heal {1.1.amount.pct.value}%], wake, and can't be stunned, rooted or lulled for [time:{1.2.buff.durationSec}s].",
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'shield',
              amount: { pct: { of: 'selfMaxHp', value: 17 } },
              durationSec: 4,
              onBreak: [{ target: { kind: 'eventSource' }, effects: [{ type: 'sleep', durationSec: 2.5 }] }],
            },
          ],
        },
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'allies', includeCenter: true },
          effects: [
            { type: 'rouse', passMinSec: 1 },
            { type: 'heal', amount: { pct: { of: 'targetMaxHp', value: 9 } } },
            { type: 'buff', buff: { id: 'wide_awake', durationSec: 3, stacking: 'refresh', steady: true } },
          ],
        },
      ],
    },
    passive: {
      id: 'sleepwalker',
      name: 'Sleepwalker',
      role: 'He has not slept in years.',
      description:
        'He never sleeps or enters the Dream. Each sleep, stun or root that his Rouse ends lands on the enemy nearest that ally, for the time it had left.',
      dreamer: { seesBoth: true, wakeful: true },
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
