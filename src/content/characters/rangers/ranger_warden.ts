import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ranger_warden',
  name: 'Grove Warden',
  faction: 'rangers',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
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
    hue: 100,
    accentHue: 152,
    tone: 1,
    gild: false,
    color: '#4f8a3c',
    height: 1.04,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.48, legs: 2, torso: 1.3, arms: 1.15, bulk: 1.3, hips: 1.15, hunch: 0 },
      parts: { torso: 'Barbarian', arms: 'Barbarian' },
      head: {
        shape: 'broad',
        skin: '#7e5638',
        nose: 'broad',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'mane',
        hairColor: '#3a2a18',
        beard: 'braided',
      },
      garb: [
        { piece: 'mantle', color: '#6a5a3a' },
        { piece: 'belt', color: '#5a4028' },
      ],
    },
  },
  stats: {
    maxHp: 878, // health
    armor: 35, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 54, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'thorn_wall',
      name: 'Thorn Wall',
      description:
        'Shields itself for {0.0}, then pushes adjacent enemies back {1.0} cell and entangles them for {1.1}s.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                flat: [172, 293, 544, 1010],
                ap: true,
              },
              durationSec: 4,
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
              type: 'knockback',
              cells: 1,
            },
            {
              type: 'root',
              durationSec: [1.5, 1.7, 1.9, 2.3],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['keen_grove_warden', 'thornbound_grove_warden'],
  stars: 1,
  rarity: 'rare',
});
