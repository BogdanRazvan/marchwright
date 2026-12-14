import { defineCharacter } from '../define';

/** A Child of Yesterday's past self (spec 0125): the boy he was, called back to fight beside him. */
export default defineCharacter({
  id: 'yesterdays_self',
  name: "Yesterday's Self",
  faction: 'hourglass',
  styles: ['dps'],
  pool: 'summon',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: [],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Cheer',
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
    hue: 44,
    accentHue: 160,
    tone: 0.72,
    gild: false,
    color: '#9a8444',
    height: 0.7,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#e6d29a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.62,
        legs: 1.42,
        torso: 1.0,
        arms: 0.86,
        bulk: 0.82,
        hips: 0.9,
        hunch: 0.06,
      },
      head: {
        shape: 'round',
        skin: '#f6dcc0',
        nose: 'small',
        brow: 0.1,
        jaw: 'none',
        eyes: 'hollow',
        hair: 'short',
        hairColor: '#e6d29a',
      },
      garb: [
        {
          piece: 'robe',
          color: '#cfe0e8',
        },
        {
          piece: 'scarf',
          color: '#d8c08a',
        },
      ],
    },
  },
  stats: {
    maxHp: 520,
    armor: 18,
    magicResist: 18,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 44,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 0,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'yesterday_idle',
      name: "Yesterday's Self",
      headline: 'Fights beside him',
      description: 'Casts nothing.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'gainMana',
              amount: {
                flat: 0,
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'deja_vu',
      name: 'Déjà Vu',
      role: 'It has fought this fight before.',
      headline: 'Strikes twice',
      description: 'Every {0.everyN}nd hit, it strikes again at once.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 2,
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'extraAttack',
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
