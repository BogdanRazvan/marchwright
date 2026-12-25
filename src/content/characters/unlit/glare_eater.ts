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
      name: 'Spit Light',
      description:
        'Heals [heal:{0.0}]. For [time:{0.1.durationSec}s], swallows the next enemy skill within {0.1.radius} cells: it heals him [heal:{0.1.steps.0.effects.0}] and hits its caster for [magic:{0.1.steps.1.effects.0}].',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            { type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 8 } } },
            {
              type: 'swallow',
              radius: 2,
              durationSec: 4.5,
              steps: [
                {
                  target: { kind: 'self' },
                  effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 20 } } }],
                },
                {
                  target: { kind: 'eventSource' },
                  effects: [
                    {
                      type: 'damage',
                      amount: { pct: { of: 'selfAttackDamage', value: 130 } },
                      damageType: 'magic',
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'dim_shell',
      name: 'Dim Shell',
      role: 'He wears the dark as a shell.',
      description:
        'When combat begins, he gains a [shield:shield of {0.0.0}] for [time:{0.0.0.durationSec}s].',
      triggers: [
        {
          trigger: 'onBattleStart',
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 20 } }, durationSec: 5 }],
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
