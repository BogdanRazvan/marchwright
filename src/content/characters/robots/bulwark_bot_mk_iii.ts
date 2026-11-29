import { defineCharacter } from '../define';
import robotBulwark from './robot_bulwark';

export default defineCharacter({
  id: 'bulwark_bot_mk_iii',
  name: 'Bulwark Bot Mk III',
  faction: 'robots',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Sword', 'Rectangle_Shield', 'Knight_Cape'],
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
    accentHue: 80,
    tone: 0.82,
    gild: true,
    color: '#4f9a9c',
    height: 1.12,
    projectile: null,
    feel: {
      weight: 1.4,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.46, legs: 1.75, torso: 1.3, arms: 1.1, bulk: 1.4, hips: 1.2, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Skeleton_Warrior', legs: 'Knight' },
      head: {
        shape: 'bot',
        skin: '#5a5c60',
        jaw: 'heavy',
        eyes: 'visor',
        eyeColor: '#7ad8ff',
        headwear: 'antenna',
        headwearColor: '#8a9098',
      },
      garb: [
        { piece: 'plating', color: '#8a9098' },
        { piece: 'pauldrons', color: '#8a9098' },
        { piece: 'tassets', color: '#8a9098' },
      ],
    },
  },
  stats: {
    maxHp: 2862, // health
    armor: 113, // reduces physical damage (basic attacks, bleed)
    magicResist: 45, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 125, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: robotBulwark.abilities.cast,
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
                      value: 4.5,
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
  upgrade: ['bulwark_bot_omega', 'titanium_bulwark_bot'],
  stars: 3,
  rarity: 'common',
});
