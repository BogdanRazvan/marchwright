import { defineCharacter } from '../define';

/** Bramble Imp, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'bramble_imp',
  name: 'Bramble Imp',
  faction: 'bramble',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 1,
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
    hue: 100,
    accentHue: 30,
    tone: 0.72,
    gild: false,
    color: '#5f7f3a',
    height: 0.95,
    projectile: null,
    feel: {
      weight: 1.2,
      impact: '#8fae5a',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.67,
        torso: 1.14,
        arms: 1.03,
        bulk: 1.22,
        hips: 1.13,
        hunch: 0.01,
      },
      head: {
        shape: 'round',
        skin: '#e0c2a0',
        nose: 'small',
        brow: 0.2,
        jaw: 'strong',
        eyes: 'dots',
        ears: 'pointed',
        hair: 'short',
        hairColor: '#2a2018',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#4f6b3a',
        },
        {
          piece: 'belt',
          color: '#8a5a3a',
        },
        {
          piece: 'pauldrons',
          color: '#4f6b3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 800,
    armor: 30,
    magicResist: 24,
    moveSpeed: 1.6,
    turnSpeed: 336,
    attackDamage: 50,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'bramble_thorn_lash',
      name: 'Thorn Lash',
      headline: 'Lashing target with thorns',
      description:
        'He lashes his target for [dmg:{0.0}] and leaves a bleed worth {0.1.dps.pct.value}% of his attack a second for [time:{ailment.bleed.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 145,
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
                  value: 12,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'bramble_thorns',
      name: 'Thorned Hide',
      role: 'Punishes whoever strikes him.',
      headline: 'Barbs guard his hide',
      description: 'An enemy whose basic attack hits him takes [dmg:{0.0.0}] back.',
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          steps: [
            {
              target: {
                kind: 'eventSource',
              },
              effects: [
                {
                  type: 'damage',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 22,
                    },
                  },
                  damageType: 'physical',
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['briar_imp'],
  stars: 1,
  rarity: 'common',
});
