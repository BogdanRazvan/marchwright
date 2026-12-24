import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'squire',
  name: 'Squire',
  faction: 'templars',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    // Leather armor, shield and short sword.
    body: 'Rogue',
    props: ['1H_Sword', 'Round_Shield'],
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
    accentHue: null,
    tone: 1,
    gild: false,
    color: '#d8c98f',
    height: 1,
    projectile: null,
    feel: { weight: 1.3, impact: '#ffe08a', debris: 'holy' },
    figure: {
      build: { head: 0.56, legs: 1.9, torso: 1.1, arms: 1, bulk: 0.9, hips: 0.9, hunch: 0 },
      parts: { torso: 'Knight' },
      head: {
        shape: 'round',
        skin: '#cfa98a',
        nose: 'small',
        brow: 0.2,
        eyes: 'dots',
        hair: 'short',
        hairColor: '#6a4a2a',
      },
      garb: [
        { piece: 'tabard', color: '#d8d0bc' },
        { piece: 'belt', color: '#4a3020' },
      ],
    },
  },
  stats: {
    maxHp: 865, // health
    armor: 40, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 54, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    // Passive only: no mana, so this placeholder (every unit names an ability) is never cast.
    cast: {
      id: 'squire_none',
      name: 'Sworn Shield',
      description: 'No active ability.',
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
    },
    passive: {
      id: 'shield_wall',
      name: 'Sworn Shield',
      role: 'Holds the line and shields the allies beside him.',
      description:
        'Allies directly beside, in front of or behind him have [buff:+{0.0.0.buff.stats.flat.armor} armor] while they stay there.',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'allies',
                includeCenter: false,
                shape: 'cross',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'squire_ward',
                    durationSec: 1.5,
                    stacking: 'refresh',
                    stats: { flat: { armor: 15 } },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onInterval',
          intervalSec: 1,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'allies',
                includeCenter: false,
                shape: 'cross',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'squire_ward',
                    durationSec: 1.5,
                    stacking: 'refresh',
                    stats: { flat: { armor: 15 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['marshal'],
  stars: 1,
  rarity: 'common',
});
