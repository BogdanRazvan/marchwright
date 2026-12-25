import { defineCharacter } from '../define';

/** The Thicket That Walks, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'thicket_that_walks',
  name: 'The Thicket That Walks',
  faction: 'bramble',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 20,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Greataxe', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Spin',
      cast: '2H_Melee_Attack_Chop',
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
    hue: 60,
    accentHue: 15,
    tone: 0.7,
    gild: true,
    color: '#4f6b3a',
    height: 1.25,
    projectile: null,
    feel: {
      weight: 1.5,
      impact: '#5f7f3a',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.68,
        torso: 1.28,
        arms: 1.21,
        bulk: 1.29,
        hips: 1.25,
        hunch: 0.15,
      },
      parts: {
        torso: 'Knight',
      },
      head: {
        shape: 'long',
        skin: '#f0d6c4',
        nose: 'hook',
        brow: 0.45,
        jaw: 'none',
        eyes: 'slits',
        ears: 'none',
        hair: 'bun',
        hairColor: '#4a3626',
        beard: 'stubble',
      },
      garb: [
        {
          piece: 'robe',
          color: '#5f7f3a',
        },
        {
          piece: 'sash',
          color: '#a06a44',
        },
        {
          piece: 'beads',
          color: '#a06a44',
        },
      ],
    },
  },
  stats: {
    maxHp: 5438,
    armor: 56,
    magicResist: 49,
    moveSpeed: 1.5,
    turnSpeed: 336,
    attackDamage: 269,
    attackSpeed: 0.72,
    range: 1,
    maxMana: 90,
    startingMana: 38,
  },
  abilities: {
    cast: {
      id: 'bramble_crushing_vines_3',
      name: 'Crushing Vines',
      description:
        'Gains a [shield:shield of {0.0}] for [time:{0.0.durationSec}s]. Vines crush enemies next to him for [dmg:{1.0}] and root them for [time:{1.1.durationSec}s].',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            { type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 26 } }, durationSec: 4 },
            { type: 'buff', buff: { id: 'wide_thicket', stacking: 'ignore' } },
          ],
        },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 180 } },
              damageType: 'physical',
            },
            { type: 'root', durationSec: 1.6 },
          ],
        },
      ],
    },
    passive: {
      id: 'thicket_aura',
      name: 'The Thicket',
      role: 'The hedge bites whatever walks close.',
      description:
        'Every [time:{0.intervalSec}s] enemies next to him ({1.steps.0.target.radius} cells once he has cast) take [dmg:{0.0.0}] and [bleed:{0.0.1.perSec}] for [time:{0.0.1.durationSec}s]. It bites {2.0.0} more times after his death.',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 2,
          selfLacks: 'wide_thicket',
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 38 } },
                  damageType: 'physical',
                },
                { type: 'ailment', element: 'bleed', dps: { pct: { of: 'selfAttackDamage', value: 6 } } },
              ],
            },
          ],
        },
        {
          trigger: 'onInterval',
          intervalSec: 2,
          selfHas: 'wide_thicket',
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 2, team: 'enemies' },
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 38 } },
                  damageType: 'physical',
                },
                { type: 'ailment', element: 'bleed', dps: { pct: { of: 'selfAttackDamage', value: 6 } } },
              ],
            },
          ],
        },
        {
          trigger: 'onDeath',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'zone',
                  radius: 2,
                  pulses: 4,
                  everySec: 2,
                  effects: [
                    {
                      type: 'damage',
                      amount: { pct: { of: 'selfAttackDamage', value: 38 } },
                      damageType: 'physical',
                    },
                    { type: 'ailment', element: 'bleed', dps: { pct: { of: 'selfAttackDamage', value: 6 } } },
                  ],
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
  rarity: 'legendary',
});
