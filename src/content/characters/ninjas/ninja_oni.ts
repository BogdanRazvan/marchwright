import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ninja_oni',
  name: 'Oni Warden',
  faction: 'ninjas',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Rectangle_Shield'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    accentHue: 71,
    tone: 1,
    gild: false,
    color: '#a8323a',
    height: 1.08,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#c89bff',
      debris: 'shadow',
    },
  },
  stats: {
    maxHp: 1066, // health
    armor: 35, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 436.8, // degrees per second
    attackDamage: 65, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
    dodgeChance: 0.2,
  },
  abilities: {
    cast: {
      id: 'oni_mask',
      name: 'Oni Mask',
      description:
        'Dons the oni mask: dodges {0.0.buff.stats.flat.dodgeChance%} more attacks for {0.0}s and taunts adjacent enemies for {1.0}s.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'oni_mask',
                durationSec: 5,
                stacking: 'refresh',
                stats: {
                  flat: {
                    dodgeChance: 0.25,
                  },
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'taunt',
              durationSec: [2.5, 2.8, 3.1, 3.8],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['silent_oni_warden', 'veiled_oni_warden'],
  stars: 1,
  rarity: 'unique',
});
