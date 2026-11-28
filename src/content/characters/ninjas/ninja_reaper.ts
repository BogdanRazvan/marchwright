import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ninja_reaper',
  name: 'Night Reaper',
  faction: 'ninjas',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['Knife', '1H_Axe_Offhand'],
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
    accentHue: 70,
    tone: 1,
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
  },
  abilities: {
    cast: {
      id: 'death_mark',
      name: 'Death Mark',
      description: 'Appears behind the farthest enemy and cuts it for {1.0} true damage.',
      steps: [
        {
          target: {
            kind: 'farthest',
            team: 'enemies',
          },
          effects: [
            {
              type: 'dash',
            },
          ],
        },
        {
          target: {
            kind: 'previous',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'true',
              amount: {
                flat: [280, 476, 882, 1638],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['silent_night_reaper', 'veiled_night_reaper'],
  stars: 1,
  rarity: 'unique',
});
