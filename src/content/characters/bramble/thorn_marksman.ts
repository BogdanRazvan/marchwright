import { defineCharacter } from '../define';

/** Thorn Marksman, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'thorn_marksman',
  name: 'Thorn Marksman',
  faction: 'bramble',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Longbow', 'Rogue_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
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
    hue: 80,
    accentHue: 20,
    tone: 0.68,
    gild: true,
    color: '#6f8f4a',
    height: 1,
    projectile: 'bolt',
    feel: {
      weight: 0.9,
      impact: '#8fae5a',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 2,
        torso: 1.03,
        arms: 1.01,
        bulk: 0.83,
        hips: 0.97,
        hunch: 0.07,
      },
      head: {
        shape: 'broad',
        skin: '#c8a078',
        nose: 'broad',
        brow: 0.45,
        jaw: 'none',
        eyes: 'patch',
        ears: 'none',
        hair: 'long',
        hairColor: '#4a3626',
        beard: 'mustache',
        headwear: 'circlet',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'apron',
          color: '#5a6b45',
        },
        {
          piece: 'satchel',
          color: '#a06a44',
        },
      ],
    },
  },
  stats: {
    maxHp: 2777,
    armor: 34,
    magicResist: 33,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 252,
    attackSpeed: 0.82,
    range: 3,
    maxMana: 70,
    startingMana: 18,
  },
  abilities: {
    cast: {
      id: 'bramble_barbed_shot_3',
      name: 'Barbed Shot',
      headline: 'Barbed arrow that bleeds',
      description:
        'A barbed shaft strikes for [dmg:{0.0}] and leaves a bleed worth {0.1.dps.pct.value}% of her attack a second for [time:{ailment.bleed.durationSec}s].',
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
                  value: 190,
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
                  value: 20,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'bramble_thorn_tips',
      name: 'Thorned Tips',
      role: 'Every arrow opens a small wound.',
      headline: 'Arrows leave bleeding wounds',
      description:
        'Her basic attacks leave a bleed worth {0.0.0.dps.pct.value}% of her attack a second for [time:{ailment.bleed.durationSec}s].',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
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
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
