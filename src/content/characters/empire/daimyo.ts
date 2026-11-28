import { defineCharacter } from '../define';

/** Eastern Empire (spec 0013). */
export default defineCharacter({
  id: 'daimyo',
  name: 'Daimyo',
  faction: 'empire',
  styles: ['dps', 'tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Longbow', 'Knight_Helmet', 'Knight_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shooting',
      attack2: '1H_Ranged_Shoot',
      attack3: 'Spellcast_Shoot',
      cast: 'Spellcast_Long',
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
    hue: 356,
    accentHue: 45,
    tone: 1.0,
    gild: true,
    color: '#c0392b',
    height: 1.15,
    projectile: 'bolt',
    feel: {
      weight: 1.1,
      impact: '#ffd27a',
      debris: 'ember',
    },
  },
  stats: {
    maxHp: 3000, // health
    armor: 80, // reduces physical damage (basic attacks, bleed)
    magicResist: 40, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 170, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'daimyo_none',
      name: 'Lord of War',
      description: 'Has no active ability; he fights with bow and blade.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'gainMana',
              amount: {
                flat: 0,
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'bow_and_blade',
      name: 'Bow and Blade',
      role: 'Shoots two at a time, and cuts down anyone who closes in.',
      description:
        'Shoots by default, and each arrow also hits the enemy nearest his target for {0.0.0}. An enemy next to him gets the katana instead, for {stats.flat.adjacentDamageBonus}% more damage.',
      stats: {
        flat: {
          adjacentDamageBonus: 60,
        },
      },
      triggers: [
        {
          trigger: 'onAttackHit',
          minDistance: 2,
          steps: [
            {
              target: {
                kind: 'nearestTo',
                origin: 'eventTarget',
                team: 'enemies',
                count: 1,
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 100,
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
  upgrade: [],
  /** Eastern Empire lines stop at 3 stars. */
  lineEnds: true,
  /** Attack priority. */
  targeting: 'adjacentFirst',
  stars: 3,
  rarity: 'rare',
});
