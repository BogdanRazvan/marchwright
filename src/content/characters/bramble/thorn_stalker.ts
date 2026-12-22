import { defineCharacter } from '../define';

/** Thorn Stalker, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'thorn_stalker',
  name: 'Thorn Stalker',
  faction: 'bramble',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife', 'Knife_Offhand', 'Rogue_Cape'],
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
    hue: 80,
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
        head: 0.55,
        legs: 1.97,
        torso: 1.13,
        arms: 1.04,
        bulk: 1.04,
        hips: 1,
        hunch: 0.09,
      },
      head: {
        shape: 'square',
        skin: '#d8b49a',
        nose: 'hook',
        brow: 0.65,
        jaw: 'pointed',
        eyes: 'glow',
        ears: 'none',
        hair: 'mane',
        hairColor: '#5a4632',
        mask: 'iron',
        headwear: 'circlet',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3f5a33',
        },
        {
          piece: 'sash',
          color: '#8a5a3a',
        },
        {
          piece: 'beads',
          color: '#8a5a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1969,
    armor: 36,
    magicResist: 28,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 162,
    attackSpeed: 0.92,
    range: 1,
    maxMana: 70,
    startingMana: 19,
  },
  abilities: {
    cast: {
      id: 'bramble_rending_cut_2',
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
                  value: 225,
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
                  value: 25,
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
          lifeSteal: 14,
        },
      },
    },
  },
  upgrade: ['bramble_reaper'],
  stars: 2,
  rarity: 'rare',
});
