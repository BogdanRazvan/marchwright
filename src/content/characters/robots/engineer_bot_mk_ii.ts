import { defineCharacter } from '../define';
import robotEngineer from './robot_engineer';

export default defineCharacter({
  id: 'engineer_bot_mk_ii',
  name: 'Engineer Bot Mk II',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Skeleton_Mage',
    props: ['2H_Staff', 'Skeleton_Rogue_Cape'],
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
    accentHue: 66,
    tone: 1,
    gild: false,
    color: '#4f9a9c',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 0.85,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.52, legs: 1.85, torso: 1.15, arms: 1.2, bulk: 0.9, hips: 0.95, hunch: 0.2 },
      parts: { torso: 'Mage', arms: 'Skeleton_Mage', legs: 'Skeleton_Mage' },
      head: {
        shape: 'dome',
        skin: '#8a5034',
        ears: 'big',
        eyes: 'lens',
        eyeColor: '#7aff9a',
        headwear: 'antenna',
        headwearColor: '#8a5034',
      },
      garb: [
        { piece: 'apron', color: '#3a2a1a' },
        { piece: 'satchel', color: '#4a3020' },
        { piece: 'vials', color: '#7aff9a' },
      ],
    },
  },
  stats: {
    maxHp: 957, // health
    armor: 13, // reduces physical damage (basic attacks, bleed)
    magicResist: 19, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 75, // per basic attack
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
  upgrade: ['engineer_bot_mk_iii', 'armored_engineer_bot'],
  stars: 2,
  rarity: 'rare',
});
