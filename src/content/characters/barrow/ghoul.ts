import { defineCharacter } from '../define';

/** The Barrow Host (spec 0052): a broad ghoul with long claws, bone spines through its back. */
export default defineCharacter({
  id: 'ghoul',
  name: 'Ghoul',
  faction: 'barrow',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['Spear', 'Skeleton_Warrior_Cloak'],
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
    tone: 0.5,
    gild: false,
    color: '#aab890',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.25,
      impact: '#d8e2c4',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.7,
        torso: 1.35,
        arms: 1.25,
        bulk: 1.3,
        hips: 1.15,
        hunch: 0.38,
      },
      head: 'own',
      garb: [
        {
          piece: 'loincloth',
          color: '#3e3a2e',
        },
        {
          piece: 'chains',
          color: '#6c6048',
        },
        {
          piece: 'bracers',
          color: '#5a5040',
        },
      ],
    },
  },
  stats: {
    maxHp: 1500, // health
    armor: 45, // reduces physical damage (basic attacks, bleed)
    magicResist: 22, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 88, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'devour_ghoul',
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
                flat: 240,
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
        hits: 6,
        sec: 2,
        hpPct: 40,
        look: 'pile',
      },
    },
  },
  upgrade: ['ghast'],
  stars: 2,
  rarity: 'common',
});
