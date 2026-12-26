import { defineCharacter } from '../define';

/** Umbral Warden, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'umbral_warden',
  name: 'Umbral Warden',
  faction: 'unlit',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Spike_Shield', 'Knight_Cape'],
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
    hue: 204,
    accentHue: 40,
    tone: 0.55,
    gild: true,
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
        head: 0.58,
        legs: 1.89,
        torso: 1.24,
        arms: 1.09,
        bulk: 1.28,
        hips: 1.19,
        hunch: 0.07,
      },
      head: {
        shape: 'square',
        skin: '#e0c2a0',
        nose: 'long',
        brow: 0.45,
        jaw: 'heavy',
        eyes: 'glow',
        ears: 'none',
        hair: 'topknot',
        hairColor: '#3a2a20',
        mask: 'grille',
        headwear: 'widebrim',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#3d4250',
        },
        {
          piece: 'belt',
          color: '#b8a678',
        },
        {
          piece: 'pauldrons',
          color: '#3d4250',
        },
      ],
    },
  },
  stats: {
    maxHp: 3700,
    armor: 52,
    magicResist: 39,
    moveSpeed: 1.6,
    turnSpeed: 384,
    attackDamage: 215,
    attackSpeed: 0.74,
    range: 1,
    maxMana: 80,
    startingMana: 28,
  },
  abilities: {
    cast: {
      id: 'unlit_swallow_light_3',
      name: 'Swallow the Sun',
      description:
        'Heals [heal:{0.0}]. For [time:{0.1.durationSec}s], swallows the next enemy skill within {0.1.radius} cells: heals [heal:{0.1.steps.0.effects.0.amount.pct.value}%], hits the caster for [magic:{0.1.steps.1.effects.0}], hides Unlit [time:{0.1.steps.2.effects.0.durationSec}s].',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            { type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 10 } } },
            {
              type: 'swallow',
              radius: 2,
              durationSec: 5,
              steps: [
                {
                  target: { kind: 'self' },
                  effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 22 } } }],
                },
                {
                  target: { kind: 'eventSource' },
                  effects: [
                    {
                      type: 'damage',
                      amount: { pct: { of: 'selfAttackDamage', value: 150 } },
                      damageType: 'magic',
                    },
                  ],
                },
                {
                  target: { kind: 'all', team: 'allies', faction: 'unlit' },
                  effects: [{ type: 'stealth', durationSec: 1.5 }],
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
              effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 26 } }, durationSec: 5 }],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
