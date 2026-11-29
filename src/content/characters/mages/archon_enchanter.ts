import { defineCharacter } from '../define';
import mageEnchanter from './mage_enchanter';

export default defineCharacter({
  id: 'archon_enchanter',
  name: 'Archon Enchanter',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Staff', 'Barbarian_Cape'],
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
    hue: 296,
    accentHue: 319,
    tone: 0.82,
    gild: true,
    color: '#8a5cc4',
    height: 1.2,
    projectile: 'orb',
    feel: {
      weight: 1.05,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.5, legs: 2.25, torso: 1.35, arms: 0.95, bulk: 0.78, hips: 0.8, hunch: 0 },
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
        headwear: 'laurel',
        headwearColor: '#5a7a3a',
        mask: 'bone',
        maskColor: '#cfc4b0',
      },
      garb: [
        { piece: 'robe', color: '#cfc4b0' },
        { piece: 'mantle', color: '#5a1e4a' },
        { piece: 'beads', color: '#b8964a' },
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
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: mageEnchanter.abilities.cast,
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
