import type { TraitDef, TraitThreshold } from '../core/defs';

/**
 * The factions (templars and the Eastern Empire; more join as their characters are drawn). A unit belongs to exactly one; bonuses count distinct unit IDs on the board.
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
        appliesTo: 'members',
        description: 'Templars gain {stats.flat.armor} armor and {stats.flat.magicResist} magic resist.',
        stats: { flat: { armor: 60, magicResist: 38 } },
      }),
      tier({
        count: 4,
        appliesTo: 'members',
        description: 'Templars gain {stats.flat.armor} armor and {stats.flat.magicResist} magic resist.',
        stats: { flat: { armor: 65, magicResist: 42 } },
      }),
    ],
  },
  empire: {
    id: 'empire',
    kind: 'faction',
    name: 'Eastern Empire',
    blurb: 'Shinobi, monk and samurai: three disciplines, one empire.',
    thresholds: [
      tier({
        count: 3,
        match: 'exactly',
        appliesTo: 'members',
        description:
          'Eastern Empire units attack {stats.pct.attackSpeed}% faster and dodge {stats.flat.dodgeChance%} of attacks.',
        stats: { pct: { attackSpeed: 40 }, flat: { dodgeChance: 0.15 } },
      }),
    ],
  },
};
