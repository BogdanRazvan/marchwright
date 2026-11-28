import { defineCharacter } from '../define';
import ninjaKunoichi from './ninja_kunoichi';

export default defineCharacter({
  id: 'midnight_kunoichi',
  name: 'Midnight Kunoichi',
  faction: 'ninjas',
  role: 'fighter',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Knife', 'Knife_Offhand', 'Knight_Helmet', 'Mage_Cape'],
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
    accentHue: 49,
    tone: 1.15,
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
    maxHp: 2280, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 265, // per basic attack
    attackSpeed: 1.04, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: ninjaKunoichi.abilities.cast,
    passive: {
      id: 'duelist',
      name: 'Duelist',
      role: 'Fast blade: every third attack strikes twice.',
      description: 'Every {0.everyN}rd attack strikes twice.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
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
  upgrade: ['kage_kunoichi', 'ghost_kunoichi'],
  stars: 3,
  rarity: 'rare',
});
