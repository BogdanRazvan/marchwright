import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ninja_kunoichi',
  name: 'Kunoichi',
  faction: 'ninjas',
  role: 'fighter',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Axe', '1H_Axe_Offhand'],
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
    hue: 43,
    accentHue: 59,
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
      id: 'backstab',
      name: 'Backstab',
      description:
        'Darts to the weakest enemy and stabs it for {1.0} damage. It bleeds {1.1} per cell it moves.',
      steps: [
        {
          target: {
            kind: 'lowest',
            team: 'enemies',
            by: 'hp',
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
              damageType: 'physical',
              amount: {
                flat: [250, 425, 788, 1463],
                ap: true,
              },
            },
            {
              type: 'dot',
              id: 'bleed',
              dps: {
                flat: [35, 60, 110, 205],
                ap: true,
              },
              durationSec: 4,
              damageType: 'physical',
              onMove: true,
            },
          ],
        },
      ],
    },
  },
  upgrade: ['silent_kunoichi', 'veiled_kunoichi'],
  stars: 1,
  rarity: 'rare',
});
