import { defineCharacter } from '../define';

/** Lantern Eater, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'lantern_eater',
  name: 'Lantern Eater',
  faction: 'unlit',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 2,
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
    hue: 232,
    accentHue: 40,
    tone: 0.55,
    gild: false,
    color: '#4a4a55',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.25,
      impact: '#8a8fa0',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.75,
        torso: 1.14,
        arms: 1.03,
        bulk: 1.22,
        hips: 1.13,
        hunch: 0.01,
      },
      head: {
        shape: 'long',
        skin: '#d8b49a',
        nose: 'broad',
        brow: 0.2,
        jaw: 'heavy',
        eyes: 'slits',
        ears: 'none',
        hair: 'topknot',
        hairColor: '#2a2018',
        headwear: 'crown',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'apron',
          color: '#555a68',
        },
        {
          piece: 'satchel',
          color: '#b8a678',
        },
      ],
    },
  },
  stats: {
    maxHp: 728,
    armor: 32,
    magicResist: 24,
    moveSpeed: 1.6,
    turnSpeed: 384,
    attackDamage: 43,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'unlit_swallow_light',
      name: 'Swallow Light',
      headline: 'Taunts and shields',
      description:
        'He swallows the light for a [shield:{0.0}] for [time:{0.0.durationSec}s] and draws every enemy within 2 cells to him for [time:{1.0.durationSec}s].',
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
                  value: 20,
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
    passive: {
      id: 'dim_shell',
      name: 'Dim Shell',
      role: 'He wears the dark as a shell.',
      headline: 'Starts with a shield',
      description:
        'At the start of battle he wears a [shield:{0.0.0}] shield for [time:{0.0.0.durationSec}s].',
      triggers: [
        {
          trigger: 'onBattleStart',
          oncePerBattle: true,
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
                  durationSec: 5,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['glare_eater'],
  stars: 1,
  rarity: 'rare',
});
