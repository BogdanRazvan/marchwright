import { defineCharacter } from '../define';

/** Bramble Archer, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'bramble_archer',
  name: 'Bramble Archer',
  faction: 'bramble',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow'],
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
    hue: 105,
    accentHue: 20,
    tone: 0.68,
    gild: false,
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
        head: 0.56,
        legs: 1.86,
        torso: 1.05,
        arms: 0.95,
        bulk: 0.89,
        hips: 0.91,
        hunch: 0.01,
      },
      head: {
        shape: 'gaunt',
        skin: '#b48c64',
        nose: 'hook',
        brow: 0.2,
        jaw: 'none',
        eyes: 'hollow',
        ears: 'none',
        hair: 'long',
        hairColor: '#6a5a44',
        beard: 'braided',
        mask: 'cloth',
        headwear: 'laurel',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#5f7f3a',
        },
        {
          piece: 'belt',
          color: '#a06a44',
        },
        {
          piece: 'pauldrons',
          color: '#5f7f3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 640,
    armor: 14,
    magicResist: 18,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 58,
    attackSpeed: 0.78,
    range: 3,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'bramble_barbed_shot',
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
                  value: 135,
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
                  value: 13,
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
                      value: 7,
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
  upgrade: ['thornstalker'],
  stars: 1,
  rarity: 'common',
});
