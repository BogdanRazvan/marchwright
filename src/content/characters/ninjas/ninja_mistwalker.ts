import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ninja_mistwalker',
  name: 'Mist Walker',
  faction: 'ninjas',
  role: 'fighter',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Skeleton_Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand'],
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
    hue: 307,
    accentHue: 54,
    tone: 1.15,
    gild: false,
    color: '#a8323a',
    height: 1.04,
    projectile: null,
    feel: {
      weight: 0.75,
      impact: '#c89bff',
      debris: 'shadow',
    },
  },
  stats: {
    maxHp: 683, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 71, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
    dodgeChance: 0.25,
  },
  abilities: {
    cast: {
      id: 'mist_veil',
      name: 'Mist Veil',
      description: 'Fades into mist for {0.0}s and heals {0.1}.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'stealth',
              durationSec: [2, 2.2, 2.5, 3],
            },
            {
              type: 'heal',
              amount: {
                flat: [200, 340, 630, 1170],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['silent_mist_walker', 'veiled_mist_walker'],
  stars: 1,
  rarity: 'rare',
});
