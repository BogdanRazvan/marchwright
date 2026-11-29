import { defineCharacter } from '../define';
import rangerDruid from './ranger_druid';

export default defineCharacter({
  id: 'wild_thorn_druid',
  name: 'Wild Thorn Druid',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Staff', 'Knight_Cape'],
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
    hue: 52,
    accentHue: 160,
    tone: 1.15,
    gild: true,
    color: '#4f8a3c',
    height: 1.12,
    projectile: 'orb',
    feel: {
      weight: 0.9,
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
        eyes: 'glow',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#4a3a24',
        beard: 'long',
        headwear: 'antlers',
        headwearColor: '#8a7a5a',
        eyeColor: '#a8ff7a',
      },
      garb: [
        { piece: 'robe', color: '#2e3a22' },
        { piece: 'mantle', color: '#6a5a3a' },
        { piece: 'horn', color: '#c8b890' },
      ],
    },
  },
  stats: {
    maxHp: 1721, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 23, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 135, // per basic attack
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
  upgrade: ['apex_thorn_druid', 'ancient_thorn_druid'],
  stars: 3,
  rarity: 'rare',
});
