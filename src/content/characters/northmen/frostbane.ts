import { defineCharacter } from '../define';

/** The Northmen raider line (spec 0048): Frostbane, an ice crusted axe, a horned helm, white braids, a frost bear pelt. */
export default defineCharacter({
  id: 'frostbane',
  name: 'Frostbane',
  faction: 'northmen',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    // An ice crusted axe, a horned helm, white braids and a frost bear pelt.
    body: 'Barbarian',
    props: ['1H_Axe', 'Barbarian_Round_Shield', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Diagonal',
      attack3: '1H_Melee_Attack_Slice_Horizontal',
      cast: '2H_Melee_Attack_Chop',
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
    hue: 200,
    accentHue: 195,
    tone: 0.6,
    gild: true,
    color: '#d6ecff',
    height: 1.08,
    projectile: null,
    feel: { weight: 1.2, impact: '#cfeaff', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.05, torso: 1.35, arms: 1.2, bulk: 1.15, hips: 1, hunch: 0.1 },
      head: {
        shape: 'broad',
        skin: '#d8b496',
        nose: 'hook',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'glow',
        hair: 'long',
        hairColor: '#eef2f6',
        beard: 'long',
        headwear: 'horns',
        headwearColor: '#c8dcea',
      },
      garb: [
        { piece: 'mantle', color: '#eef4f8' },
        { piece: 'spikedPauldrons', color: '#9ab4c8' },
        { piece: 'bracers', color: '#9ab4c8' },
      ],
    },
  },
  stats: {
    maxHp: 3680, // health
    armor: 30, // reduces physical damage (basic attacks, bleed)
    magicResist: 18, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 624, // degrees per second (fast)
    attackDamage: 253, // per basic attack
    attackSpeed: 0.95, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'hew_frostbane',
      name: 'Hew',
      description:
        'Strikes for [dmg:{0.0}]. A [frost:chilled] target takes [dmg:{0.0.breakChill.bonusPct}% more], loses its frost, and the blow jumps to the next one. A kill puts [frost:{1.0.stacks} frost] on enemies by it.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { flat: 340 },
              breakChill: { bonusPct: 100, jumps: 3 },
            },
          ],
        },
        {
          target: { kind: 'area', center: 'previous', radius: 1, team: 'enemies' },
          needs: { kill: true },
          effects: [{ type: 'ailment', element: 'frost', dps: { flat: 0 }, stacks: 3 }],
        },
      ],
    },
    passive: {
      id: 'shatter',
      name: 'Shatter',
      role: 'Breaks frozen foes: hits chilled enemies much harder.',
      description:
        'Deals [dmg:{stats.flat.vsChilledPct}% more damage] to [frost:chilled ({ailment.frost.chilledAt}+ frost stacks)] enemies. Every {0.everyN}th hit in a row on the same enemy adds [frost:{0.0.0.stacks} frost stacks].',
      stats: { flat: { vsChilledPct: 80 } },
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 4,
          sameTarget: true,
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'ailment', element: 'frost', dps: { flat: 0 }, stacks: 3 }],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** Northmen lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
