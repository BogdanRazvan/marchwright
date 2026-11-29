import { defineCharacter } from '../define';

export default defineCharacter({
  id: 'mage_enchanter',
  name: 'Enchanter',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Skeleton_Mage',
    props: ['1H_Wand', 'Spellbook'],
    clips: {
      idle: 'Idle',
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
    hue: 296,
    accentHue: 348,
    tone: 1,
    gild: false,
    color: '#8a5cc4',
    height: 1.04,
    projectile: 'orb',
    feel: {
      weight: 0.8,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.5, legs: 2.15, torso: 1.25, arms: 0.95, bulk: 0.78, hips: 0.8, hunch: 0 },
      parts: { torso: 'Mage' },
      head: {
        shape: 'long',
        skin: '#b48c64',
        nose: 'long',
        brow: 0.3,
        eyes: 'slits',
        hair: 'long',
        hairColor: '#1a1018',
        ears: 'pointed',
      },
      garb: [
        { piece: 'robe', color: '#5a1e4a' },
        { piece: 'beads', color: '#b8964a' },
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
      id: 'empower',
      name: 'Empower',
      description:
        'Grants all allies {0.0.buff.stats.flat.abilityPower}% ability power and {0.0.buff.stats.flat.magicPen%} magic penetration for {0.0}s.',
      steps: [
        {
          target: {
            kind: 'all',
            team: 'allies',
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'empowered',
                durationSec: [6, 6.6, 7.5, 9],
                stacking: 'refresh',
                stats: {
                  flat: {
                    abilityPower: 30,
                    magicPen: 0.2,
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
  upgrade: ['adept_enchanter', 'warded_enchanter'],
  stars: 1,
  rarity: 'rare',
});
