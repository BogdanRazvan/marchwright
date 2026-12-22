import { defineCharacter } from '../define';

/** Thornstalker, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'thornstalker',
  name: 'Thornstalker',
  faction: 'bramble',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow', 'Rogue_Cape'],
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
    hue: 92,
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
        head: 0.58,
        legs: 1.93,
        torso: 1.1,
        arms: 0.98,
        bulk: 0.92,
        hips: 0.94,
        hunch: 0.04,
      },
      head: {
        shape: 'long',
        skin: '#e0c2a0',
        nose: 'none',
        brow: 0.65,
        jaw: 'none',
        eyes: 'slits',
        ears: 'none',
        hair: 'bun',
        hairColor: '#5a4632',
        beard: 'full',
        mask: 'iron',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#6f7f4a',
        },
        {
          piece: 'bracers',
          color: '#8a5a3a',
        },
        {
          piece: 'skirt',
          color: '#6f7f4a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1497,
    armor: 24,
    magicResist: 26,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 136,
    attackSpeed: 0.8,
    range: 3,
    maxMana: 70,
    startingMana: 14,
  },
  abilities: {
    cast: {
      id: 'bramble_barbed_shot_2',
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
                  value: 160,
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
                  value: 16,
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
                      value: 9,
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
  upgrade: ['thorn_marksman'],
  stars: 2,
  rarity: 'common',
});
