import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): a towering ghast, crowned in grave gold, that will not stay down. */
export default defineCharacter({
  id: 'ghast',
  name: 'Ghast',
  faction: 'barrow',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['Spear', 'Grave_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Diagonal',
      attack3: '1H_Melee_Attack_Stab',
      cast: '1H_Melee_Attack_Jump_Chop',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_C_Skeletons',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 95,
    accentHue: 60,
    tone: 0.6,
    gild: true,
    color: '#c0cca4',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.25,
      impact: '#d8e2c4',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.8,
        torso: 1.45,
        arms: 1.3,
        bulk: 1.4,
        hips: 1.2,
        hunch: 0.3,
      },
      head: 'own',
      garb: [
        {
          piece: 'loincloth',
          color: '#2e3a26',
        },
        {
          piece: 'spikedPauldrons',
          color: '#5a5040',
        },
        {
          piece: 'chains',
          color: '#9aa98a',
        },
        {
          piece: 'greaves',
          color: '#4a4438',
        },
      ],
    },
  },
  stats: {
    maxHp: 3303, // health
    armor: 65, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 190, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'devour_ghast',
      name: 'Devour',
      description:
        'Bites his target for [dmg:{0.0} damage] and [heal:heals himself for {1.0.amount.pct.value}%] of the damage dealt. If the bite kills, he [heal:heals {1.0.killMult} times as much].',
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
                flat: 450,
              },
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'heal',
              amount: {
                pct: {
                  of: 'previousStepDamage',
                  value: 50,
                },
              },
              killMult: 3,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'reassemble',
      name: 'Reassemble',
      role: 'Falls apart, then pulls itself back together.',
      description:
        'The first time he dies each fight, he becomes a bone pile. He [heal:gets up with {reassemble.hpPct}% health] after [time:{reassemble.sec}s], unless enemies hit the pile {reassemble.hits} times first.',
      reassemble: {
        hits: 5,
        sec: 4,
        hpPct: 40,
        look: 'pile',
      },
    },
  },
  upgrade: [],
  /** Barrow Host lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
