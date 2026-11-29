import { defineCharacter } from '../define';
import rangerDruid from './ranger_druid';

export default defineCharacter({
  id: 'keen_thorn_druid',
  name: 'Keen Thorn Druid',
  faction: 'rangers',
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
    hue: 126,
    accentHue: 167,
    tone: 1,
    gild: false,
    color: '#4f8a3c',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 0.85,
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
        headwear: 'laurel',
        headwearColor: '#4a6a2a',
      },
      garb: [
        { piece: 'robe', color: '#2e3a22' },
        { piece: 'mantle', color: '#6a5a3a' },
        { piece: 'beads', color: '#5a4028' },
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
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: rangerDruid.abilities.cast,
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
  upgrade: ['wild_thorn_druid', 'elder_thorn_druid'],
  stars: 2,
  rarity: 'rare',
});
