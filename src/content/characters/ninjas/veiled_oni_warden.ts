import { defineCharacter } from '../define';
import ninjaOni from './ninja_oni';

export default defineCharacter({
  id: 'veiled_oni_warden',
  name: 'Veiled Oni Warden',
  faction: 'ninjas',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['2H_Axe', 'Skeleton_Warrior_Helmet', 'Skeleton_Rogue_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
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
    hue: 329,
    accentHue: 175,
    tone: 0.82,
    gild: false,
    color: '#a8323a',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 1.5,
      impact: '#c89bff',
      debris: 'shadow',
    },
  },
  stats: {
    maxHp: 1540, // health
    armor: 44, // reduces physical damage (basic attacks, bleed)
    magicResist: 25, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 436.8, // degrees per second
    attackDamage: 130, // per basic attack
    attackSpeed: 0.69, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
    dodgeChance: 0.2,
  },
  abilities: {
    cast: ninjaOni.abilities.cast,
    passive: {
      id: 'vanguard',
      name: 'Vanguard',
      role: 'Brawler: hits harder and faster, heals from its blows.',
      description: 'Heals for {0.0.0} by its attacks.',
      triggers: [
        {
          trigger: 'onAttackHit',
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
                      of: 'eventDamage',
                      value: 40,
                    },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['midnight_oni_warden', 'phantom_oni_warden'],
  stars: 2,
  rarity: 'unique',
});
