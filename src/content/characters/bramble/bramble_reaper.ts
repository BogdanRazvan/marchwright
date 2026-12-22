import { defineCharacter } from '../define';

/** Bramble Reaper, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'bramble_reaper',
  name: 'Bramble Reaper',
  faction: 'bramble',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Sword', 'Knife_Offhand', 'Rogue_Cape'],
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
    hue: 70,
    accentHue: 10,
    tone: 0.62,
    gild: true,
    color: '#3f5a33',
    height: 1,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#7a9a4e',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.57,
        legs: 1.84,
        torso: 1.06,
        arms: 1.07,
        bulk: 0.95,
        hips: 1.03,
        hunch: 0.12,
      },
      head: {
        shape: 'round',
        skin: '#b48c64',
        nose: 'none',
        brow: 0.45,
        jaw: 'pointed',
        eyes: 'dots',
        ears: 'none',
        hair: 'braid',
        hairColor: '#4a3626',
        beard: 'long',
        headwear: 'laurel',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#6b5a3a',
        },
        {
          piece: 'belt',
          color: '#a06a44',
        },
        {
          piece: 'pauldrons',
          color: '#6b5a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 3750,
    armor: 46,
    magicResist: 35,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 310,
    attackSpeed: 0.94,
    range: 1,
    maxMana: 70,
    startingMana: 23,
  },
  abilities: {
    cast: {
      id: 'bramble_rending_cut_3',
      name: 'Rending Cut',
      headline: 'Deep cut that bleeds',
      description:
        'She tears into her target for [dmg:{0.0}], more against a wounded one, and leaves a bleed worth {0.1.dps.pct.value}% of her attack a second for [time:{ailment.bleed.durationSec}s].',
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
                  value: 265,
                },
              },
              damageType: 'physical',
              lowHpBonusPct: 25,
            },
            {
              type: 'ailment',
              element: 'bleed',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 30,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'sap_drinker',
      name: 'Sap Drinker',
      role: 'Drinks the sap of what she cuts.',
      headline: 'Heals from her damage',
      description: 'Heals for {stats.flat.lifeSteal}% of the damage she deals.',
      stats: {
        flat: {
          lifeSteal: 17,
        },
      },
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
