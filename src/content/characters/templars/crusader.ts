import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'crusader',
  name: 'Crusader',
  faction: 'templars',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // Very heavy plate and a big two-handed sword.
    body: 'Knight',
    props: ['2H_Sword', 'Knight_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Slice',
      attack2: '2H_Melee_Attack_Stab',
      attack3: '2H_Melee_Attack_Chop',
      cast: '2H_Melee_Attack_Spin',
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
    gild: true,
    color: '#d8c98f',
    height: 1.12,
    projectile: null,
    feel: { weight: 1.55, impact: '#ffe08a', debris: 'holy' },
    figure: {
      build: { head: 0.46, legs: 2.1, torso: 1.3, arms: 1.15, bulk: 1.25, hips: 1.05, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Knight', legs: 'Knight' },
      head: {
        shape: 'long',
        skin: '#cfa98a',
        nose: 'long',
        brow: 0.8,
        jaw: 'strong',
        eyes: 'slits',
        hair: 'short',
        hairColor: '#c8b890',
        headwear: 'greathelm',
        headwearColor: '#c9a24a',
      },
      garb: [
        { piece: 'tabard', color: '#d8d0bc' },
        { piece: 'chains', color: '#7a7e84' },
        { piece: 'greaves', color: '#7a7e84' },
        { piece: 'shoulderCape', color: '#7a1a16' },
      ],
    },
  },
  stats: {
    maxHp: 2700, // health
    armor: 75, // reduces physical damage (basic attacks, bleed)
    magicResist: 40, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 264, // degrees per second
    attackDamage: 190, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'cleaving_arc',
      name: 'Cleaving Arc',
      description:
        '[dmg:{1.0}] to his target, [dmg:{0.0}] to up to 2 beside it; all [dmg:bleed {1.1} per cell moved] for [time:5s]. Target knocked back {1.2} cell.',
      headline: 'Cleave and hurl',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
            radius: 1,
            team: 'enemies',
            includeCenter: false,
            max: 2,
          },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 220, ap: true } },
            {
              type: 'dot',
              id: 'bleed',
              dps: { flat: 90, ap: true },
              durationSec: 5,
              damageType: 'physical',
              onMove: true,
            },
          ],
        },
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 300, ap: true } },
            {
              type: 'dot',
              id: 'bleed',
              dps: { flat: 90, ap: true },
              durationSec: 5,
              damageType: 'physical',
              onMove: true,
            },
            { type: 'knockback', cells: 1 },
          ],
        },
      ],
    },
    passive: {
      id: 'unbroken',
      name: 'Unbroken',
      role: 'Shrugs off the opening blows, then cleaves.',
      description: 'Blocks the [shield:first 3 attacks] of a fight.',
      headline: 'Blocks opening blows',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'block', attacks: 3 }] }],
        },
      ],
    },
  },
  upgrade: [],
  /** The templar lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
