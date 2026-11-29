import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'mage_pyromancer',
  name: 'Pyromancer',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Staff'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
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
    hue: 318,
    accentHue: 324,
    tone: 0.82,
    gild: false,
    color: '#8a5cc4',
    height: 1.04,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.52, legs: 1.95, torso: 1.2, arms: 1.1, bulk: 1, hips: 0.9, hunch: 0.05 },
      parts: { torso: 'Barbarian' },
      head: {
        shape: 'square',
        skin: '#7e5638',
        nose: 'broad',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'mohawk',
        hairColor: '#8a2a10',
        scar: true,
      },
      garb: [
        { piece: 'apron', color: '#3a2418' },
        { piece: 'vials', color: '#ff7a2a' },
      ],
    },
  },
  stats: {
    maxHp: 549, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 15, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 39, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
    magicPen: 0.25,
  },
  abilities: {
    cast: {
      id: 'fireball',
      name: 'Fireball',
      description:
        'Throws a fireball at its target for {0.0} damage. It burns for {0.1} per second for {0.1.durationSec}s.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                flat: [230, 391, 725, 1346],
                ap: true,
              },
            },
            {
              type: 'dot',
              id: 'burn',
              dps: {
                flat: [40, 68, 126, 234],
                ap: true,
              },
              durationSec: 3,
              damageType: 'magic',
            },
          ],
        },
      ],
    },
  },
  upgrade: ['adept_pyromancer', 'warded_pyromancer'],
  stars: 1,
  rarity: 'rare',
});
