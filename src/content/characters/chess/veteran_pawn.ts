import { defineCharacter } from '../define';

/** The Pawn at two stars (spec 0127): many games behind him, still marching. */
export default defineCharacter({
  id: 'veteran_pawn',
  name: 'Veteran Pawn',
  faction: 'chess',
  class: 'blade',
  styles: ['dps'],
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
    hue: 40,
    accentHue: 30,
    tone: 0.7,
    gild: false,
    color: '#ece4d0',
    height: 0.98,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.82,
        torso: 1.08,
        arms: 1.02,
        bulk: 1.02,
        hips: 1.02,
        hunch: 0.04,
      },
      head: {
        shape: 'round',
        skin: '#d8b894',
        nose: 'small',
        brow: 0.4,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#3a2a1e',
        beard: 'stubble',
        headwear: 'coif',
        headwearColor: '#ece4d0',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#ece4d0',
        },
        {
          piece: 'pauldrons',
          color: '#ece4d0',
        },
        {
          piece: 'belt',
          color: '#7b5432',
        },
      ],
    },
  },
  stats: {
    maxHp: 1660,
    armor: 38,
    magicResist: 30,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 117,
    attackSpeed: 0.82,
    range: 1,
    maxMana: 70,
    startingMana: 25,
  },
  abilities: {
    cast: {
      id: 'pawn_thrust_veteran_pawn',
      name: 'Pawn Thrust',
      headline: 'Thrusts through two',
      description: 'He thrusts through his target and the enemy behind his target: [dmg:{0.0}] to each.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 170,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'line',
            team: 'enemies',
            beyond: 1,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 170,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'promotion',
      name: 'Promotion',
      role: 'Every pawn carries a crown in his pack.',
      headline: 'Crowned at the end',
      description:
        "On the enemy's back row he is promoted: he moves as a queen, with {piece.promotePct}% more health and attack damage.",
      piece: {
        kind: 'pawn',
        promotePct: 45,
      },
    },
  },
  upgrade: ['iron_pawn'],
  stars: 2,
  rarity: 'common',
});
