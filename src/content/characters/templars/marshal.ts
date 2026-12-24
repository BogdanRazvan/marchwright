import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'marshal',
  name: 'Marshal',
  faction: 'templars',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // Heavy plate, shield and mace (an axe stands in until a mace asset is added).
    body: 'Knight',
    props: ['1H_Axe', 'Rectangle_Shield', 'Knight_Cape'],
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
    height: 1.05,
    projectile: null,
    feel: { weight: 1.35, impact: '#ffe08a', debris: 'holy' },
    figure: {
      build: { head: 0.48, legs: 1.95, torso: 1.25, arms: 1.1, bulk: 1.3, hips: 1.15, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Barbarian', legs: 'Knight' },
      head: {
        shape: 'broad',
        skin: '#c48a6c',
        nose: 'broad',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'shaved',
        hairColor: '#5a5048',
        beard: 'full',
        scar: true,
      },
      garb: [
        { piece: 'mantle', color: '#3a2a22' },
        { piece: 'spikedPauldrons', color: '#7a7e84' },
        { piece: 'tassets', color: '#7a7e84' },
      ],
    },
  },
  stats: {
    maxHp: 1410, // health
    armor: 70, // reduces physical damage (basic attacks, bleed)
    magicResist: 35, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 78, // per basic attack
    attackSpeed: 0.62, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'bulwark',
      name: 'Bulwark',
      description:
        'Gains a [shield:shield of {0.0}] for [time:{0.0.durationSec}s]. If enemies break it, it bursts and enemies next to him take [dmg:{0.0.onBreak.0.effects.0} damage].',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'shield',
              amount: { flat: 338 },
              durationSec: 6,
              onBreak: [
                {
                  target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
                  effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 140 } }],
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'iron_wall',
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
                    id: 'marshal_ward',
                    durationSec: 1.5,
                    stacking: 'refresh',
                    stats: { flat: { armor: 25 } },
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
                    id: 'marshal_ward',
                    durationSec: 1.5,
                    stacking: 'refresh',
                    stats: { flat: { armor: 25 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['crusader'],
  stars: 2,
  rarity: 'common',
});
