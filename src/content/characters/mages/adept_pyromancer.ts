import { defineCharacter } from '../define';
import magePyromancer from './mage_pyromancer';

export default defineCharacter({
  id: 'adept_pyromancer',
  name: 'Adept Pyromancer',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Barbarian',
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
    hue: 270,
    accentHue: 316,
    tone: 0.82,
    gild: false,
    color: '#8a5cc4',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 0.95,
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
        beard: 'stubble',
        headwear: 'bandana',
        headwearColor: '#6a1a10',
      },
      garb: [
        { piece: 'apron', color: '#3a2418' },
        { piece: 'vials', color: '#ff7a2a' },
        { piece: 'bandolier', color: '#2a1a10' },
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
    magicPen: 0.25,
  },
  abilities: {
    cast: magePyromancer.abilities.cast,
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
  upgrade: ['arcane_pyromancer', 'runebound_pyromancer'],
  stars: 2,
  rarity: 'rare',
});
