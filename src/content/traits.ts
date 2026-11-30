import type { TraitDef, TraitThreshold } from '../core/defs';

/**
 * The traits (spec 0030): every unit counts toward its faction (templars, the Eastern Dynasty) and its
 * class (vanguard, blade, mystic, marksman), and each counts distinct unit IDs on the board. Most bonuses
 * go to the whole team; a deep trait may give its own units more (`memberStats`, `memberTriggers`).
 * Power per slot is budgeted with `npm run factions` (see .agents/skills/faction-builder).
 */

const tier = (t: TraitThreshold): TraitThreshold => t;

export const traits: Record<string, TraitDef> = {
  templars: {
    id: 'templars',
    kind: 'faction',
    name: 'Templars',
    blurb: 'Plate and faith: they hold the line while the crossbows punch through.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description: 'Your units gain {stats.flat.armor} armor and {stats.flat.magicResist} magic resist.',
        stats: { flat: { armor: 20, magicResist: 15 } },
      }),
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description: 'Your units gain {stats.flat.armor} armor and {stats.flat.magicResist} magic resist.',
        stats: { flat: { armor: 35, magicResist: 25 } },
      }),
    ],
  },
  empire: {
    id: 'empire',
    kind: 'faction',
    name: 'Eastern Dynasty',
    blurb: 'Shinobi, monk and samurai: three disciplines, one empire.',
    thresholds: [
      tier({
        count: 3,
        match: 'exactly',
        appliesTo: 'allAllies',
        description:
          'Your units attack {stats.pct.attackSpeed}% faster. Eastern Dynasty units attack {memberStats.pct.attackSpeed}% faster still and dodge {memberStats.flat.dodgeChance%} of attacks.',
        stats: { pct: { attackSpeed: 10 } },
        memberStats: { pct: { attackSpeed: 30 }, flat: { dodgeChance: 0.15 } },
      }),
    ],
  },
  vanguard: {
    id: 'vanguard',
    kind: 'class',
    name: 'Vanguard',
    blurb: 'The front line: they take the first blows so the rest can work.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description: 'At the start of battle, your units gain a shield of {0.0.0} of their max health.',
        triggers: [
          {
            trigger: 'onBattleStart',
            oncePerBattle: true,
            steps: [
              {
                target: { kind: 'self' },
                effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 16 } } }],
              },
            ],
          },
        ],
      }),
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description:
          'At the start of battle, your units gain a shield of {0.0.0} of their max health; Vanguards gain {memberTriggers.0.steps.0.effects.0} more.',
        triggers: [
          {
            trigger: 'onBattleStart',
            oncePerBattle: true,
            steps: [
              {
                target: { kind: 'self' },
                effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 18 } } }],
              },
            ],
          },
        ],
        memberTriggers: [
          {
            trigger: 'onBattleStart',
            oncePerBattle: true,
            steps: [
              {
                target: { kind: 'self' },
                effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 15 } } }],
              },
            ],
          },
        ],
      }),
    ],
  },
  blade: {
    id: 'blade',
    kind: 'class',
    name: 'Blade',
    blurb: 'Steel up close: quick hands that strike twice before the foe recovers.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description: 'Your units have a {0.chance%} chance to strike again with each attack.',
        triggers: [
          {
            trigger: 'onAttack',
            chance: 0.2,
            steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'extraAttack' }] }],
          },
        ],
      }),
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description:
          'Your units have a {0.chance%} chance to strike again with each attack; Blades roll a second {memberTriggers.0.chance%} chance.',
        triggers: [
          {
            trigger: 'onAttack',
            chance: 0.22,
            steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'extraAttack' }] }],
          },
        ],
        memberTriggers: [
          {
            trigger: 'onAttack',
            chance: 0.3,
            steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'extraAttack' }] }],
          },
        ],
      }),
    ],
  },
  mystic: {
    id: 'mystic',
    kind: 'class',
    name: 'Mystic',
    blurb: 'Talismans, prayers and the Way: spells that turn a fight.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description: 'Your units gain {stats.flat.abilityPower} ability power.',
        stats: { flat: { abilityPower: 35 } },
      }),
      tier({
        count: 4,
        appliesTo: 'allAllies',
        description:
          'Your units gain {stats.flat.abilityPower} ability power; Mystics also start with {memberStats.flat.startingMana} more mana.',
        stats: { flat: { abilityPower: 45 } },
        memberStats: { flat: { startingMana: 20 } },
      }),
    ],
  },
  marksman: {
    id: 'marksman',
    kind: 'class',
    name: 'Marksman',
    blurb: 'Bows and bolts: the farther the target, the harder it lands.',
    thresholds: [
      tier({
        count: 2,
        appliesTo: 'allAllies',
        description:
          'Your units deal {stats.flat.damagePerCell}% more attack damage per cell to their target.',
        stats: { flat: { damagePerCell: 7 } },
      }),
    ],
  },
};
