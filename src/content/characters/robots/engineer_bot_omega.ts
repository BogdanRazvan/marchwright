import { defineCharacter } from '../define';
import robotEngineer from './robot_engineer';

export default defineCharacter({
  id: 'engineer_bot_omega',
  name: 'Engineer Bot Omega',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['2H_Staff', 'Mage_Cape'],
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
    hue: null,
    accentHue: 134,
    tone: 1.15,
    gild: true,
    color: '#4f9a9c',
    height: 1.2,
    projectile: 'orb',
    feel: {
      weight: 0.95,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.52, legs: 1.95, torso: 1.3, arms: 1.2, bulk: 0.9, hips: 0.95, hunch: 0.2 },
      parts: { torso: 'Mage', arms: 'Skeleton_Mage', legs: 'Skeleton_Mage' },
      head: {
        shape: 'dome',
        skin: '#8a5034',
        ears: 'big',
        eyes: 'lens',
        eyeColor: '#7aff9a',
        headwear: 'halo',
        headwearColor: '#7aff9a',
      },
      garb: [
        { piece: 'robe', color: '#2a1e14' },
        { piece: 'collar', color: '#9a7a3a' },
        { piece: 'vials', color: '#7aff9a' },
        { piece: 'pipes', color: '#9a7a3a' },
      ],
    },
  },
  stats: {
    maxHp: 2976, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 26, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 234, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 45, // mana at the start of a battle
  },
  abilities: {
    cast: robotEngineer.abilities.cast,
    passive: {
      id: 'arcanist',
      name: 'Arcanist',
      role: 'Burst caster: more spell power and faster casting.',
      description: 'Gains {stats.flat.abilityPower}% ability power. After casting, restores {0.0.0} mana.',
      stats: {
        flat: {
          abilityPower: 20,
        },
      },
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'gainMana',
                  amount: {
                    flat: 15,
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
  stars: 4,
  rarity: 'rare',
});
