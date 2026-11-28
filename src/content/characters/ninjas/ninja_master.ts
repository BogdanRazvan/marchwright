import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ninja_master',
  name: 'Shadow Master',
  faction: 'ninjas',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['1H_Sword', 'Knife_Offhand'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Dualwield_Melee_Attack_Slice',
      attack2: 'Dualwield_Melee_Attack_Stab',
      attack3: '1H_Melee_Attack_Slice_Diagonal',
      cast: 'Dualwield_Melee_Attack_Chop',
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
    hue: 355,
    accentHue: 37,
    tone: 1.15,
    gild: false,
    color: '#a8323a',
    height: 1.08,
    projectile: null,
    feel: {
      weight: 0.75,
      impact: '#c89bff',
      debris: 'shadow',
    },
  },
  stats: {
    maxHp: 829, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 86, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
    dodgeChance: 0.1,
  },
  abilities: {
    cast: {
      id: 'thousand_cuts',
      name: 'Thousand Cuts',
      description: 'Strikes its target for {0.0} damage and attacks it twice more at once.',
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
                flat: [150, 255, 473, 878],
                ap: true,
              },
            },
            {
              type: 'extraAttack',
            },
            {
              type: 'extraAttack',
            },
          ],
        },
      ],
    },
  },
  upgrade: ['silent_shadow_master', 'veiled_shadow_master'],
  stars: 1,
  rarity: 'unique',
});
