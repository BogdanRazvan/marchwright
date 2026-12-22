import { defineCharacter } from '../define';

/** Bramble Heart, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'bramble_heart',
  name: 'Bramble Heart',
  faction: 'bramble',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Axe'],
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
    hue: 84,
    accentHue: 15,
    tone: 0.7,
    gild: false,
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
        head: 0.5,
        legs: 1.54,
        torso: 1.3,
        arms: 1.15,
        bulk: 1.35,
        hips: 1.19,
        hunch: 0.09,
      },
      head: {
        shape: 'round',
        skin: '#e0c2a0',
        nose: 'small',
        brow: 0.2,
        jaw: 'none',
        eyes: 'dots',
        ears: 'none',
        hair: 'bun',
        hairColor: '#6a5a44',
        beard: 'full',
        mask: 'cloth',
        headwear: 'circlet',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#6b5a3a',
        },
        {
          piece: 'bracers',
          color: '#a06a44',
        },
        {
          piece: 'skirt',
          color: '#6b5a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1186,
    armor: 36,
    magicResist: 34,
    moveSpeed: 1.5,
    turnSpeed: 336,
    attackDamage: 59,
    attackSpeed: 0.68,
    range: 1,
    maxMana: 90,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'bramble_crushing_vines',
      name: 'Crushing Vines',
      headline: 'Roots and shields',
      description:
        'Vines [shield:shield him for {0.0}] for [time:{0.0.durationSec}s]; they crush enemies within 1 cell for [dmg:{1.0}] and root them for [time:{1.1.durationSec}s].',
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
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 115,
                },
              },
              damageType: 'physical',
            },
            {
              type: 'root',
              durationSec: 1.2,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'thicket_aura',
      name: 'The Thicket',
      role: 'The hedge bites whatever walks close.',
      headline: 'Thorns bite nearby foes',
      description:
        'Every [time:{0.intervalSec}s] enemies within 1 cell take [dmg:{0.0.0}] and bleed for {0.0.1.dps.pct.value}% of his attack a second for [time:{ailment.bleed.durationSec}s].',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 2,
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
                  type: 'damage',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 26,
                    },
                  },
                  damageType: 'physical',
                },
                {
                  type: 'ailment',
                  element: 'bleed',
                  dps: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 4,
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['briar_colossus'],
  stars: 1,
  rarity: 'legendary',
});
