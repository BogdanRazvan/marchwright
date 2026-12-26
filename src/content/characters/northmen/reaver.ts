import { defineCharacter } from '../define';

/** The Northmen raider line (spec 0048): a reaver, rime on his mail, axe and shield, a white wolf pelt. */
export default defineCharacter({
  id: 'reaver',
  name: 'Reaver',
  faction: 'northmen',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // Rime on his mail, a frosted axe, a white wolf pelt and a cape.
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
    hue: 205,
    accentHue: 195,
    tone: 0.6,
    gild: false,
    color: '#b8d4e6',
    height: 1.04,
    projectile: null,
    feel: { weight: 1.1, impact: '#cfeaff', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2, torso: 1.28, arms: 1.15, bulk: 1.05, hips: 1, hunch: 0.05 },
      head: {
        shape: 'square',
        skin: '#e0bc9c',
        nose: 'broad',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'slits',
        hair: 'braid',
        hairColor: '#d8c8a8',
        beard: 'braided',
      },
      garb: [
        { piece: 'mantle', color: '#dcdcd8' },
        { piece: 'bracers', color: '#7a8a96' },
        { piece: 'belt', color: '#4a3a2a' },
      ],
    },
  },
  stats: {
    maxHp: 1760, // health
    armor: 22, // reduces physical damage (basic attacks, bleed)
    magicResist: 12, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.7, // cells per second
    turnSpeed: 624, // degrees per second (fast)
    attackDamage: 142, // per basic attack
    attackSpeed: 0.95, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'hew_reaver',
      name: 'Hew',
      description:
        'Strikes for [dmg:{0.0} damage], [dmg:{0.0.breakChill.bonusPct}% more] if the target is [frost:chilled ({ailment.frost.chilledAt}+ frost)], ending its frost. On a kill, enemies next to the victim get [frost:{0.0.ifKills.effects.0.stacks} frost stacks].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { flat: 180 },
              breakChill: { bonusPct: 100 },
              ifKills: {
                radius: 1,
                effects: [{ type: 'ailment', element: 'frost', dps: { flat: 0 }, stacks: 3 }],
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'shatter',
      name: 'Ice Breaker',
      role: 'Breaks frozen foes: hits chilled enemies much harder.',
      description:
        'Deals [dmg:{stats.flat.vsChilledPct}% more damage] to [frost:chilled ({ailment.frost.chilledAt}+ frost stacks)] enemies. Every {0.everyN}th hit in a row on the same enemy adds [frost:{0.0.0.stacks} frost stacks].',
      stats: { flat: { vsChilledPct: 60 } },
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
  upgrade: ['frostbane'],
  stars: 2,
  rarity: 'common',
});
