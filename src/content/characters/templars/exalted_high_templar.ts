import { defineCharacter } from '../define';
import templarHigh from './templar_high';

export default defineCharacter({
  id: 'exalted_high_templar',
  name: 'Exalted High Templar',
  faction: 'templars',
  role: 'tank',
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Axe', 'Round_Shield', 'Knight_Helmet', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    accentHue: 121,
    tone: 1,
    gild: true,
    color: '#d8c98f',
    height: 1.12,
    projectile: null,
    feel: {
      weight: 1.5,
      impact: '#ffe08a',
      debris: 'holy',
    },
  },
  stats: {
    maxHp: 2862, // health
    armor: 79, // reduces physical damage (basic attacks, bleed)
    magicResist: 68, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 125, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: templarHigh.abilities.cast,
    passive: {
      id: 'bastion',
      name: 'Bastion',
      role: 'Protector: heavy armor, shields the allies beside it.',
      description: 'Every {0.intervalSec}s, shields itself and adjacent allies for {0.0.0}.',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 5,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'allies',
              },
              effects: [
                {
                  type: 'shield',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 6,
                    },
                  },
                  durationSec: 3,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['grand_high_templar', 'saint_high_templar'],
  stars: 3,
  rarity: 'unique',
});
