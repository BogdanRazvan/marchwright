import { defineCharacter } from '../define';

/** The Pawn at three stars (spec 0127): a pawn cast in iron, who has never once stepped back. */
export default defineCharacter({
  id: 'iron_pawn',
  name: 'Iron Pawn',
  faction: 'chess',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 12,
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
    gild: true,
    color: '#ece4d0',
    height: 1.01,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.84,
        torso: 1.1,
        arms: 1.04,
        bulk: 1.1,
        hips: 1.04,
        hunch: 0.03,
      },
      head: {
        shape: 'square',
        skin: '#d0b08c',
        nose: 'small',
        brow: 0.5,
        jaw: 'strong',
        eyes: 'visor',
        hair: 'bald',
        headwear: 'greathelm',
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
          piece: 'greaves',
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
    maxHp: 3557,
    armor: 48,
    magicResist: 40,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 243,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 70,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'pawn_thrust_iron_pawn',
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
                  value: 210,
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
                  value: 210,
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
        promotePct: 50,
      },
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
