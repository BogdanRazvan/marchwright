import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ninja_bladedancer',
  name: 'Blade Dancer',
  faction: 'ninjas',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Knife', 'Knife_Offhand'],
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
    hue: 329,
    accentHue: 68,
    tone: 0.82,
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
  },
  abilities: {
    cast: {
      id: 'blade_dance',
      name: 'Blade Dance',
      description:
        'Spins through adjacent enemies for {0.0} damage, leaving them bleeding {0.1} per cell, and attacks {1.0.buff.stats.pct.attackSpeed}% faster for {1.0}s.',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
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
              type: 'dot',
              id: 'bleed',
              dps: {
                flat: [30, 51, 95, 176],
                ap: true,
              },
              durationSec: 4,
              damageType: 'physical',
              onMove: true,
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'dancing',
                durationSec: 3,
                stacking: 'refresh',
                stats: {
                  pct: {
                    attackSpeed: 40,
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['silent_blade_dancer', 'veiled_blade_dancer'],
  stars: 1,
  rarity: 'rare',
});
