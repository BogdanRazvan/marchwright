import { defineCharacter } from '../define';
import mageArchmage from './mage_archmage';

export default defineCharacter({
  id: 'arcane_archmage',
  name: 'Arcane Archmage',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Staff', 'Mage_Hat', 'Mage_Cape'],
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
    hue: 318,
    accentHue: 324,
    tone: 1.15,
    gild: true,
    color: '#8a5cc4',
    height: 1.12,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c7b2ff',
      debris: 'arcane',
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
    magicPen: 0.4,
  },
  abilities: {
    cast: mageArchmage.abilities.cast,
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
  upgrade: ['archon_archmage', 'eternal_archmage'],
  stars: 3,
  rarity: 'unique',
});
