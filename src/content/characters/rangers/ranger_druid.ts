import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'ranger_druid',
  name: 'Thorn Druid',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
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
    hue: 100,
    accentHue: 171,
    tone: 1,
    gild: false,
    color: '#4f8a3c',
    height: 1.04,
    projectile: 'orb',
    feel: {
      weight: 0.8,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.5, legs: 1.95, torso: 1.2, arms: 1, bulk: 0.9, hips: 0.95, hunch: 0.2 },
      parts: { torso: 'Mage' },
      head: {
        shape: 'long',
        skin: '#a87a52',
        nose: 'long',
        brow: 0.6,
        eyes: 'dots',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#4a3a24',
        beard: 'long',
      },
      garb: [
        { piece: 'robe', color: '#2e3a22' },
        { piece: 'beads', color: '#5a4028' },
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
  },
  abilities: {
    cast: {
      id: 'entangling_roots',
      name: 'Entangling Roots',
      description: 'Roots its target and adjacent enemies for {0.0}s and poisons them for {0.1} per second.',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'root',
              durationSec: [2, 2.2, 2.5, 3],
            },
            {
              type: 'dot',
              id: 'poison',
              dps: {
                flat: [30, 51, 95, 176],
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
  upgrade: ['keen_thorn_druid', 'thornbound_thorn_druid'],
  stars: 1,
  rarity: 'rare',
});
