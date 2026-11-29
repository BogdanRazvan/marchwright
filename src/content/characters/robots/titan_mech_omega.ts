import { defineCharacter } from '../define';
import robotTitan from './robot_titan';

export default defineCharacter({
  id: 'titan_mech_omega',
  name: 'Titan Mech Omega',
  faction: 'robots',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['1H_Sword', 'Barbarian_Round_Shield', 'Skeleton_Rogue_Cape'],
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
    accentHue: 179,
    tone: 1,
    gild: true,
    color: '#4f9a9c',
    height: 1.2,
    projectile: null,
    feel: {
      weight: 1.45,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.42, legs: 1.95, torso: 1.45, arms: 1.25, bulk: 1.45, hips: 1.3, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Barbarian', legs: 'Knight' },
      head: {
        shape: 'bot',
        skin: '#2e2e32',
        jaw: 'strong',
        brow: 1,
        eyes: 'visor',
        eyeColor: '#ffb02a',
        headwear: 'crown',
        headwearColor: '#9a7a3a',
        mask: 'iron',
        maskColor: '#2e2e32',
      },
      garb: [
        { piece: 'plating', color: '#9a7a3a' },
        { piece: 'spikedPauldrons', color: '#2e2e32' },
        { piece: 'pipes', color: '#9a7a3a' },
        { piece: 'banner', color: '#6a1a10' },
      ],
    },
  },
  stats: {
    maxHp: 5560, // health
    armor: 144, // reduces physical damage (basic attacks, bleed)
    magicResist: 53, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 243, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: robotTitan.abilities.cast,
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
  upgrade: [],
  stars: 4,
  rarity: 'unique',
});
