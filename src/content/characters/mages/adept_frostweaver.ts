import { defineCharacter } from '../define';
import mageFrostweaver from './mage_frostweaver';

export default defineCharacter({
  id: 'adept_frostweaver',
  name: 'Adept Frostweaver',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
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
    hue: 222,
    accentHue: 332,
    tone: 0.82,
    gild: false,
    color: '#8a5cc4',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 0.85,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.52, legs: 2, torso: 1.2, arms: 1, bulk: 0.85, hips: 0.85, hunch: 0.05 },
      parts: { arms: 'Rogue' },
      head: {
        shape: 'round',
        skin: '#a9bccb',
        nose: 'small',
        brow: 0.4,
        eyes: 'dots',
        hair: 'braid',
        hairColor: '#e0e8f0',
        headwear: 'coif',
        headwearColor: '#8a9aa8',
      },
      garb: [
        { piece: 'skirt', color: '#2a3a4a' },
        { piece: 'mantle', color: '#d8e0e8' },
        { piece: 'scarf', color: '#9ab0c8' },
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
    cast: mageFrostweaver.abilities.cast,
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
  upgrade: ['arcane_frostweaver', 'runebound_frostweaver'],
  stars: 2,
  rarity: 'rare',
});
