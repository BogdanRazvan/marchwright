import { defineCharacter } from '../define';

/** The Chess Court's common blade (spec 0127): he marches ahead, and on the last row he is crowned. */
export default defineCharacter({
  id: 'pawn',
  name: 'Pawn',
  faction: 'chess',
  class: 'blade',
  styles: ['dps'],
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
    hue: 40,
    accentHue: 30,
    tone: 0.7,
    gild: false,
    color: '#ece4d0',
    height: 0.95,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.8,
        torso: 1.05,
        arms: 1,
        bulk: 0.95,
        hips: 1,
        hunch: 0.05,
      },
      head: {
        shape: 'round',
        skin: '#e0c2a0',
        nose: 'small',
        brow: 0.3,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#4a3626',
        headwear: 'skullcap',
        headwearColor: '#ece4d0',
      },
      garb: [
        {
          piece: 'tabard',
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
    maxHp: 772,
    armor: 26,
    magicResist: 20,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 60,
    attackSpeed: 0.8,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'pawn_thrust',
      name: 'Pawn Thrust',
      description: 'Thrusts through his target and the enemy right behind it for [dmg:{0.0}] each.',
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
                  value: 150,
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
                  value: 150,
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
      description:
        "On the enemy's back row he gains [buff:+{piece.promotePct}% health and attack damage] for the fight. With the Chess Court bonus, he then moves as a queen.",
      piece: {
        kind: 'pawn',
        promotePct: 40,
      },
    },
  },
  upgrade: ['veteran_pawn'],
  stars: 1,
  rarity: 'common',
});
