import { defineCharacter } from '../define';

/** Glare Eater, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'glare_eater',
  name: 'Glare Eater',
  faction: 'unlit',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 6,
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
    hue: 218,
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
        head: 0.56,
        legs: 1.82,
        torso: 1.19,
        arms: 1.06,
        bulk: 1.25,
        hips: 1.16,
        hunch: 0.04,
      },
      head: {
        shape: 'broad',
        skin: '#b48c64',
        nose: 'small',
        brow: 0.65,
        jaw: 'heavy',
        eyes: 'patch',
        ears: 'pointed',
        hair: 'shaved',
        hairColor: '#8a8078',
        beard: 'stubble',
        mask: 'cloth',
        headwear: 'cowl',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3a3d48',
        },
        {
          piece: 'sash',
          color: '#cdbb88',
        },
        {
          piece: 'beads',
          color: '#cdbb88',
        },
      ],
    },
  },
  stats: {
    maxHp: 1918,
    armor: 42,
    magicResist: 32,
    moveSpeed: 1.6,
    turnSpeed: 384,
    attackDamage: 112,
    attackSpeed: 0.72,
    range: 1,
    maxMana: 80,
    startingMana: 24,
  },
  abilities: {
    cast: {
      id: 'unlit_swallow_light_2',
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
                  value: 26,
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
              durationSec: 2.0,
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
                      value: 20,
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
  upgrade: ['umbral_warden'],
  stars: 2,
  rarity: 'rare',
});
