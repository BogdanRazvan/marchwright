import { defineCharacter } from '../define';
import rangerWarden from './ranger_warden';

export default defineCharacter({
  id: 'apex_grove_warden',
  name: 'Apex Grove Warden',
  faction: 'rangers',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Axe', 'Round_Shield', 'Rogue_Cape'],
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
    hue: 126,
    accentHue: 143,
    tone: 1,
    gild: true,
    color: '#4f8a3c',
    height: 1.2,
    projectile: null,
    feel: {
      weight: 1.55,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.48, legs: 2.1, torso: 1.4, arms: 1.15, bulk: 1.45, hips: 1.15, hunch: 0 },
      parts: { torso: 'Barbarian', arms: 'Barbarian' },
      head: {
        shape: 'broad',
        skin: '#7e5638',
        nose: 'broad',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'glow',
        hair: 'mane',
        hairColor: '#3a2a18',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#6a5a3a',
        eyeColor: '#a8ff7a',
      },
      garb: [
        { piece: 'mantle', color: '#6a5a3a' },
        { piece: 'spikedPauldrons', color: '#5a4028' },
        { piece: 'tabard', color: '#2e3a22' },
        { piece: 'greaves', color: '#5a4028' },
      ],
    },
  },
  stats: {
    maxHp: 5700, // health
    armor: 92, // reduces physical damage (basic attacks, bleed)
    magicResist: 53, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 250, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: rangerWarden.abilities.cast,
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
  rarity: 'rare',
});
