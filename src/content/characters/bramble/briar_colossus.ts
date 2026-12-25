import { defineCharacter } from '../define';

/** Briar Colossus, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'briar_colossus',
  name: 'Briar Colossus',
  faction: 'bramble',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 8,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Axe', 'Barbarian_Cape'],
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
    hue: 72,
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
        head: 0.52,
        legs: 1.61,
        torso: 1.35,
        arms: 1.18,
        bulk: 1.38,
        hips: 1.22,
        hunch: 0.12,
      },
      head: {
        shape: 'gaunt',
        skin: '#c8a078',
        nose: 'long',
        brow: 0.65,
        jaw: 'none',
        eyes: 'hollow',
        ears: 'none',
        hair: 'long',
        hairColor: '#5a4632',
        beard: 'mustache',
        mask: 'iron',
        headwear: 'laurel',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'apron',
          color: '#4f6b3a',
        },
        {
          piece: 'satchel',
          color: '#8a5a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2560,
    armor: 46,
    magicResist: 42,
    moveSpeed: 1.5,
    turnSpeed: 336,
    attackDamage: 127,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 90,
    startingMana: 34,
  },
  abilities: {
    cast: {
      id: 'bramble_crushing_vines_2',
      name: 'Crushing Vines',
      description:
        'Gains a [shield:shield of {0.0}] for [time:{0.0.durationSec}s]. Vines crush enemies next to him for [dmg:{1.0}] and root them for [time:{1.1.durationSec}s].',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            { type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 22 } }, durationSec: 4 },
            { type: 'buff', buff: { id: 'wide_thicket', stacking: 'ignore' } },
          ],
        },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 145 } },
              damageType: 'physical',
            },
            { type: 'root', durationSec: 1.4 },
          ],
        },
      ],
    },
    passive: {
      id: 'thicket_aura',
      name: 'The Thicket',
      role: 'The hedge bites whatever walks close.',
      description:
        'Every [time:{0.intervalSec}s] enemies next to him ({1.steps.0.target.radius} cells once he has cast) take [dmg:{0.0.0}] and [bleed:{0.0.1.perSec}] for [time:{0.0.1.durationSec}s].',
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
                  amount: { pct: { of: 'selfAttackDamage', value: 32 } },
                  damageType: 'physical',
                },
                { type: 'ailment', element: 'bleed', dps: { pct: { of: 'selfAttackDamage', value: 5 } } },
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
                  amount: { pct: { of: 'selfAttackDamage', value: 32 } },
                  damageType: 'physical',
                },
                { type: 'ailment', element: 'bleed', dps: { pct: { of: 'selfAttackDamage', value: 5 } } },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['thicket_that_walks'],
  stars: 2,
  rarity: 'legendary',
});
