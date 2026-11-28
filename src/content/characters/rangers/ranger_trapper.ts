import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ranger_trapper',
  name: 'Trapper',
  faction: 'rangers',
  role: 'marksman',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Crossbow', 'Knife_Offhand'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: '2H_Ranged_Shoot',
      cast: '1H_Ranged_Shooting',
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
    hue: 126,
    accentHue: 141,
    tone: 1,
    gild: false,
    color: '#4f8a3c',
    height: 1,
    projectile: 'bolt',
    feel: {
      weight: 0.8,
      impact: '#b8ec8a',
      debris: 'nature',
    },
  },
  stats: {
    maxHp: 430, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 54, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'snare_shot',
      name: 'Snare Shot',
      description: 'Entangles its target for {0.0}s and hits it for {0.1} damage.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'root',
              durationSec: [2, 2.2, 2.5, 3],
            },
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                flat: [130, 221, 410, 761],
                ap: true,
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['keen_trapper', 'thornbound_trapper'],
  stars: 1,
  rarity: 'common',
});
