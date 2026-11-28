import { defineCharacter } from '../define';
import ninjaReaper from './ninja_reaper';

export default defineCharacter({
  id: 'kage_night_reaper',
  name: 'Kage Night Reaper',
  faction: 'ninjas',
  role: 'fighter',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Axe', '1H_Axe_Offhand', 'Mage_Cape'],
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
    hue: 21,
    accentHue: 53,
    tone: 0.82,
    gild: true,
    color: '#a8323a',
    height: 1.2,
    projectile: null,
    feel: {
      weight: 0.9,
      impact: '#c89bff',
      debris: 'shadow',
    },
  },
  stats: {
    maxHp: 4500, // health
    armor: 35, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 520, // per basic attack
    attackSpeed: 1.04, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: ninjaReaper.abilities.cast,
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
  upgrade: [],
  stars: 4,
  rarity: 'unique',
});
