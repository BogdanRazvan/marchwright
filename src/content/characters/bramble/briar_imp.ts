import { defineCharacter } from '../define';

/** Briar Imp, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'briar_imp',
  name: 'Briar Imp',
  faction: 'bramble',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 4,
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
    hue: 88,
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
        head: 0.56,
        legs: 1.74,
        torso: 1.19,
        arms: 1.06,
        bulk: 1.25,
        hips: 1.16,
        hunch: 0.04,
      },
      head: {
        shape: 'gaunt',
        skin: '#c8a078',
        nose: 'long',
        brow: 0.65,
        jaw: 'strong',
        eyes: 'hollow',
        ears: 'none',
        hair: 'wild',
        hairColor: '#8a8078',
        beard: 'long',
        headwear: 'circlet',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#5f7f3a',
        },
        {
          piece: 'bracers',
          color: '#a06a44',
        },
        {
          piece: 'skirt',
          color: '#5f7f3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1640,
    armor: 40,
    magicResist: 32,
    moveSpeed: 1.6,
    turnSpeed: 336,
    attackDamage: 102,
    attackSpeed: 0.72,
    range: 1,
    maxMana: 80,
    startingMana: 24,
  },
  abilities: {
    cast: {
      id: 'bramble_thorn_lash_2',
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
                  value: 170,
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
                  value: 15,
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
                      value: 27,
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
  upgrade: ['thornwarden'],
  stars: 2,
  rarity: 'common',
});
