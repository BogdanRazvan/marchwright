import { defineCharacter } from '../define';

/** Bramble Stalker, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'bramble_stalker',
  name: 'Bramble Stalker',
  faction: 'bramble',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife', 'Knife_Offhand'],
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
    hue: 90,
    accentHue: 10,
    tone: 0.62,
    gild: false,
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
        head: 0.53,
        legs: 1.9,
        torso: 1.08,
        arms: 1.01,
        bulk: 1.01,
        hips: 0.97,
        hunch: 0.06,
      },
      head: {
        shape: 'broad',
        skin: '#f0d6c4',
        nose: 'long',
        brow: 0.2,
        jaw: 'pointed',
        eyes: 'patch',
        ears: 'none',
        hair: 'braid',
        hairColor: '#6a5a44',
        beard: 'goatee',
        mask: 'cloth',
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
    maxHp: 800,
    armor: 26,
    magicResist: 20,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 66,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 70,
    startingMana: 15,
  },
  abilities: {
    cast: {
      id: 'bramble_rending_cut',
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
                  value: 165,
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
                  value: 18,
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
          lifeSteal: 10,
        },
      },
    },
  },
  upgrade: ['thorn_stalker'],
  stars: 1,
  rarity: 'rare',
});
