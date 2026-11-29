import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ranger_scout',
  name: 'Scout',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['2H_Crossbow'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Ranged_Shoot',
      attack2: '1H_Ranged_Shoot',
      attack3: '2H_Ranged_Shooting',
      cast: '2H_Ranged_Shooting',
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
    hue: 100,
    accentHue: 169,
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
    figure: {
      build: { head: 0.48, legs: 2.25, torso: 1.2, arms: 1.05, bulk: 0.78, hips: 0.78, hunch: 0.1 },
      parts: { legs: 'Rogue' },
      head: {
        shape: 'long',
        skin: '#b48c64',
        nose: 'small',
        brow: 0.3,
        eyes: 'slits',
        ears: 'pointed',
        hair: 'short',
        hairColor: '#2a3018',
        headwear: 'hood',
        headwearColor: '#2e3a22',
      },
      garb: [
        { piece: 'scarf', color: '#6a5a3a' },
        { piece: 'satchel', color: '#4a3624' },
      ],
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
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'poison_arrow',
      name: 'Poison Arrow',
      description:
        'Shoots its target for {0.0} damage and poisons it for {0.1} per second, slowing its movement.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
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
              id: 'poison',
              dps: {
                flat: [35, 60, 110, 205],
                ap: true,
              },
              durationSec: 4,
              damageType: 'magic',
              stats: {
                pct: {
                  moveSpeed: -35,
                },
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['keen_scout', 'thornbound_scout'],
  stars: 1,
  rarity: 'common',
});
