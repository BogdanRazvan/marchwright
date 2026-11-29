import { defineCharacter } from '../define';
import robotBulwark from './robot_bulwark';

export default defineCharacter({
  id: 'bulwark_bot_mk_ii',
  name: 'Bulwark Bot Mk II',
  faction: 'robots',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['1H_Sword', 'Spike_Shield', 'Skeleton_Rogue_Cape'],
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
    accentHue: 81,
    tone: 0.82,
    gild: false,
    color: '#4f9a9c',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 1.35,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.46, legs: 1.75, torso: 1.25, arms: 1.1, bulk: 1.35, hips: 1.2, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Skeleton_Warrior', legs: 'Knight' },
      head: {
        shape: 'bot',
        skin: '#5a5c60',
        jaw: 'heavy',
        eyes: 'visor',
        eyeColor: '#7ad8ff',
        headwear: 'crest',
        headwearColor: '#5a5c60',
      },
      garb: [
        { piece: 'plating', color: '#5a5c60' },
        { piece: 'pauldrons', color: '#5a5c60' },
        { piece: 'rivets', color: '#9a7a3a' },
      ],
    },
  },
  stats: {
    maxHp: 1639, // health
    armor: 94, // reduces physical damage (basic attacks, bleed)
    magicResist: 38, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 72, // per basic attack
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
  upgrade: ['bulwark_bot_mk_iii', 'armored_bulwark_bot'],
  stars: 2,
  rarity: 'common',
});
