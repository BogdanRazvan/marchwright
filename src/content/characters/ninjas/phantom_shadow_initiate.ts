import { defineCharacter } from '../define';
import ninjaInitiate from './ninja_initiate';

export default defineCharacter({
  id: 'phantom_shadow_initiate',
  name: 'Phantom Shadow Initiate',
  faction: 'ninjas',
  role: 'fighter',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Skeleton_Rogue',
    props: ['2H_Sword', 'Skeleton_Rogue_Hood', 'Skeleton_Rogue_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Slice',
      attack2: '2H_Melee_Attack_Stab',
      attack3: '2H_Melee_Attack_Chop',
      cast: '2H_Melee_Attack_Spin',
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
    accentHue: 175,
    tone: 0.82,
    gild: true,
    color: '#a8323a',
    height: 1.12,
    projectile: null,
    feel: {
      weight: 0.85,
      impact: '#c89bff',
      debris: 'shadow',
    },
  },
  stats: {
    maxHp: 2850, // health
    armor: 33, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 245, // per basic attack
    attackSpeed: 0.68, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
    dodgeChance: 0.1,
  },
  abilities: {
    cast: ninjaInitiate.abilities.cast,
    passive: {
      id: 'juggernaut',
      name: 'Juggernaut',
      role: 'Heavy hitter: huge health, a second wind when low.',
      description:
        'The first time it drops below {0.hpThreshold%} health it heals {0.0.0} and attacks {0.0.1.buff.stats.pct.attackSpeed}% faster for {0.0.1.buff.durationSec}s.',
      triggers: [
        {
          trigger: 'onLowHealth',
          hpThreshold: 0.4,
          oncePerBattle: true,
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 30,
                    },
                  },
                },
                {
                  type: 'buff',
                  buff: {
                    id: 'second_wind',
                    durationSec: 5,
                    stats: {
                      pct: {
                        attackSpeed: 50,
                      },
                    },
                    stacking: 'refresh',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['kage_shadow_initiate', 'ghost_shadow_initiate'],
  stars: 3,
  rarity: 'common',
});
