import { defineCharacter } from '../define';
import templarCrusader from './templar_crusader';

export default defineCharacter({
  id: 'exalted_crusader',
  name: 'Exalted Crusader',
  faction: 'templars',
  role: 'fighter',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Sword', 'Knife_Offhand', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Dualwield_Melee_Attack_Slice',
      attack2: 'Dualwield_Melee_Attack_Stab',
      attack3: '1H_Melee_Attack_Slice_Diagonal',
      cast: 'Dualwield_Melee_Attack_Chop',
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
    accentHue: 168,
    tone: 0.82,
    gild: true,
    color: '#d8c98f',
    height: 1.12,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#ffe08a',
      debris: 'holy',
    },
  },
  stats: {
    maxHp: 2048, // health
    armor: 53, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 235, // per basic attack
    attackSpeed: 1.04, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: templarCrusader.abilities.cast,
    passive: {
      id: 'duelist',
      name: 'Duelist',
      role: 'Fast blade: every third attack strikes twice.',
      description: 'Every {0.everyN}rd attack strikes twice.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'extraAttack',
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['grand_crusader', 'saint_crusader'],
  stars: 3,
  rarity: 'rare',
});
